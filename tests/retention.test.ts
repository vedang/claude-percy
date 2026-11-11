import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import {
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { afterEach, expect, test } from "vitest";

const roots: string[] = [];
function harness() {
  mkdirSync(".cache/tests", { recursive: true });
  const root = mkdtempSync(resolve(".cache/tests/retention-"));
  roots.push(root);
  const scope = { sessionId: "retention", project: resolve(".") };
  function call(
    command: string,
    data: object = {},
    sessionId = scope.sessionId,
  ) {
    const child = spawnSync(
      process.execPath,
      ["--experimental-strip-types", "src/archive-cli.ts"],
      {
        env: { ...process.env, XDG_STATE_HOME: root },
        encoding: "utf8",
        input: JSON.stringify({
          schema: 1,
          scope: { ...scope, sessionId },
          command,
          ...data,
        }),
      },
    );
    if (!child.stdout) throw new Error(child.stderr);
    return JSON.parse(child.stdout);
  }
  const messages = [
    {
      role: "assistant",
      text: "Exact retained evidence\n".repeat(100),
      toolUses: [],
    },
    { role: "assistant", text: "Other evidence\n".repeat(200), toolUses: [] },
    { role: "user", text: "Current task\n".repeat(12000), toolUses: [] },
  ];
  let id = "";
  for (const [i, message] of messages.entries()) {
    const captured = call("capture", {
      uuid: `retention-${i}`,
      door: "response",
      message: {
        type: message.role,
        role: message.role,
        content: [{ type: "text", text: message.text }],
      },
    });
    if (i === 0) id = captured.id;
  }
  const scopeRoot = resolve(root, "claude-percy", id.slice(0, 24));
  function age(days: number) {
    const path = resolve(scopeRoot, "owner.json");
    const owner = JSON.parse(readFileSync(path, "utf8"));
    writeFileSync(
      path,
      JSON.stringify({
        ...owner,
        touchedAt: new Date(Date.now() - days * 86400000).toISOString(),
      }),
    );
  }
  const prune = () => call("prune", {}, "maintenance");
  function crashPrune(boundary: string) {
    const child = spawnSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "tests/support/archive-crash.mjs",
        boundary,
      ],
      {
        env: { ...process.env, XDG_STATE_HOME: root },
        encoding: "utf8",
        input: JSON.stringify({
          schema: 1,
          scope: { ...scope, sessionId: "maintenance" },
          command: "prune",
        }),
      },
    );
    expect(child.signal, child.stderr).toBe("SIGKILL");
  }
  return { root, scopeRoot, scope, call, age, prune, crashPrune, id, messages };
}
afterEach(() => {
  roots.splice(0).forEach((root) => {
    rmSync(root, { recursive: true, force: true });
  });
});

test.each([29, 31])(
  "the default expires evidence only after 30 inactive days (%i days)",
  (days) => {
    const h = harness();
    expect(h.call("release").ok).toBe(true);
    h.age(days);
    const pruned = h.prune();
    expect(pruned.ok).toBe(true);
    expect(pruned.pruned).toEqual(days > 30 ? [h.id.slice(0, 24)] : []);
    const recalled = h.call("read", { id: h.id });
    if (days < 30) expect(recalled.text).toBe(h.messages[0].text);
    else {
      expect(recalled.code).toBe("evidence_expired");
      expect(recalled.message).toBe("archived evidence expired after 30 days");
      const marker = resolve(h.scopeRoot, "expired.json");
      const record = JSON.parse(readFileSync(marker, "utf8"));
      expect(record).toMatchObject({
        scopeId: h.id.slice(0, 24),
        reason: "inactive_30_days",
        complete: true,
      });
      expect(Number.isFinite(Date.parse(record.prunedAt))).toBe(true);
      expect(record.sourceCount).toBe(3);
      expect(statSync(marker).mode & 0o777).toBe(0o600);
      expect(readdirSync(resolve(h.scopeRoot, "sources"))).toEqual([]);
      const fresh = h.call("capture", {
        uuid: "fresh-after-expiry",
        door: "response",
        message: {
          type: "assistant",
          role: "assistant",
          content: [{ type: "text", text: "new evidence after expiry" }],
        },
      });
      expect(h.call("read", { id: fresh.id }).text).toBe(
        "new evidence after expiry",
      );
    }
  },
);

test("a live active host is never expired just because its claim is old", () => {
  const h = harness();
  h.age(90);
  expect(h.prune()).toMatchObject({ ok: true, pruned: [] });
  expect(h.call("read", { id: h.id }).text).toBe(h.messages[0].text);
});

test.each(["pending", "prepared", "uncertain", "observed"])(
  "retention preserves %s intent until reconciliation settles it",
  (stage) => {
    const h = harness();
    const indexed = h.call("index", { messages: h.messages });
    expect(
      h.call("plan", {
        messages: h.messages,
        digest: indexed.digest,
        from: h.id,
        to: h.id,
        note: "Complete.",
      }).ok,
    ).toBe(true);
    if (stage !== "pending") {
      const prepared = h.call("apply", { messages: h.messages });
      expect(prepared.ok).toBe(true);
      if (stage === "observed") {
        h.messages[0] = {
          role: "assistant",
          text: prepared.replacement.text,
          toolUses: [],
        };
        expect(h.call("reconcile", { messages: h.messages }).ok).toBe(true);
      }
      if (stage === "uncertain") {
        h.messages[0].text = "mismatched history";
        expect(h.call("reconcile", { messages: h.messages }).code).toBe(
          "reconciliation_required",
        );
      }
    }
    h.call("release");
    h.age(31);
    expect(h.prune().pruned).toEqual(
      stage === "observed" ? [h.id.slice(0, 24)] : [],
    );
    expect(existsSync(resolve(h.scopeRoot, "sources", `${h.id}.json`))).toBe(
      stage !== "observed",
    );
  },
);

test.each(["scope", "directory", "file"])(
  "pruning refuses an out-of-root %s symlink without changing its target",
  (kind) => {
    const h = harness();
    h.call("release");
    h.age(31);
    const outside = resolve(h.root, "not-percy");
    mkdirSync(outside, { mode: 0o755 });
    const sentinel = resolve(outside, "keep.txt");
    writeFileSync(sentinel, "outside evidence must survive", { mode: 0o644 });
    const target =
      kind === "scope"
        ? h.scopeRoot
        : kind === "directory"
          ? resolve(h.scopeRoot, "sources")
          : resolve(h.scopeRoot, "sources", `${h.id}.json`);
    rmSync(target, { recursive: true });
    symlinkSync(kind === "file" ? sentinel : outside, target);
    expect(h.prune().code).toBe("unsafe_prune_path");
    expect(existsSync(resolve(h.scopeRoot, "expired.json"))).toBe(false);
    expect(readFileSync(sentinel, "utf8")).toBe(
      "outside evidence must survive",
    );
    expect(statSync(sentinel).mode & 0o777).toBe(0o644);
    expect(readdirSync(outside)).toEqual(["keep.txt"]);
  },
);

test("a dead active host starts a full inactivity period when its death is detected", async () => {
  const h = harness();
  h.call("release");
  const host = spawn(process.execPath, ["tests/support/archive-host.mjs"], {
    env: { ...process.env, XDG_STATE_HOME: h.root },
    stdio: ["pipe", "pipe", "pipe"],
  });
  try {
    const lines = createInterface({ input: host.stdout })[
      Symbol.asyncIterator
    ]();
    host.stdin.write(
      `${JSON.stringify({ schema: 1, scope: h.scope, command: "status" })}\n`,
    );
    const status = await lines.next();
    if (status.done) throw new Error("host_exited");
    expect(JSON.parse(JSON.parse(status.value).stdout).ok).toBe(true);
    host.kill("SIGKILL");
    await once(host, "exit");
    h.age(90);
    expect(h.prune()).toMatchObject({ ok: true, pruned: [] });
    const owner = JSON.parse(
      readFileSync(resolve(h.scopeRoot, "owner.json"), "utf8"),
    );
    expect(owner.active).toBe(false);
    expect(Date.now() - Date.parse(owner.touchedAt)).toBeLessThan(10000);
    expect(existsSync(resolve(h.scopeRoot, "sources", `${h.id}.json`))).toBe(
      true,
    );
    h.age(31);
    expect(h.prune().pruned).toEqual([h.id.slice(0, 24)]);
  } finally {
    if (host.exitCode === null && host.signalCode === null) {
      host.kill();
      await once(host, "exit");
    }
  }
});

test("pruning skips a busy transaction and can recover its dead holder later", async () => {
  const h = harness();
  h.call("release");
  h.age(31);
  const holder = spawn(
    process.execPath,
    [
      "--experimental-strip-types",
      "tests/support/archive-lock-holder.mjs",
      JSON.stringify(h.scope),
      "transaction-only",
    ],
    {
      env: { ...process.env, XDG_STATE_HOME: h.root },
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
  try {
    await Promise.race([
      once(holder.stdout, "data"),
      once(holder, "exit").then(() => {
        throw new Error("holder_exited");
      }),
    ]);
    const pruned = h.prune();
    expect(pruned).toMatchObject({
      ok: true,
      pruned: [],
      skipped: [h.id.slice(0, 24)],
    });
    expect(existsSync(resolve(h.scopeRoot, "sources", `${h.id}.json`))).toBe(
      true,
    );
    holder.kill("SIGKILL");
    await once(holder, "exit");
    expect(h.prune().pruned).toEqual([h.id.slice(0, 24)]);
  } finally {
    if (holder.exitCode === null && holder.signalCode === null) {
      holder.kill();
      await once(holder, "exit");
    }
  }
});

test.each([
  "expired.json:temporary",
  "expired.json",
  "prune_delete",
  "expired_complete",
])("pruning resumes safely after a crash at %s", (boundary) => {
  const h = harness();
  h.call("release");
  h.age(31);
  h.crashPrune(boundary);
  if (boundary === "expired.json:temporary") {
    expect(existsSync(resolve(h.scopeRoot, "expired.json"))).toBe(false);
    expect(existsSync(resolve(h.scopeRoot, "sources", `${h.id}.json`))).toBe(
      true,
    );
  } else if (boundary !== "expired_complete") {
    expect(h.call("read", { id: h.id }).message).toBe(
      "archived evidence expired after 30 days",
    );
    expect(h.call("capture", { uuid: "must-not-write" }).code).toBe(
      "pruning_required",
    );
  }
  const pruned = h.prune();
  expect(pruned.ok).toBe(true);
  expect(pruned.pruned).toEqual(
    boundary === "expired_complete" ? [] : [h.id.slice(0, 24)],
  );
  expect(h.call("read", { id: h.id }).message).toBe(
    "archived evidence expired after 30 days",
  );
});

test("pruning refuses a multiply linked file without changing its outside link", () => {
  const h = harness();
  h.call("release");
  h.age(31);
  const outside = resolve(h.root, "outside-linked-file");
  writeFileSync(outside, "outside bytes", { mode: 0o644 });
  linkSync(outside, resolve(h.scopeRoot, "linked-file"));
  expect(h.prune().code).toBe("unsafe_prune_path");
  expect(existsSync(resolve(h.scopeRoot, "expired.json"))).toBe(false);
  expect(readFileSync(outside, "utf8")).toBe("outside bytes");
  expect(statSync(outside).mode & 0o777).toBe(0o644);
  expect(statSync(outside).nlink).toBe(2);
});

test("an arbitrary requested path is refused rather than used as a pruning target", () => {
  const h = harness();
  expect(
    h.call("prune", { path: resolve(h.root, "..") }, "maintenance").code,
  ).toBe("invalid_prune_request");
  expect(h.call("read", { id: h.id }).text).toBe(h.messages[0].text);
});
