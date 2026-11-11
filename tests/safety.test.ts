import {
  type ChildProcessWithoutNullStreams,
  spawn,
  spawnSync,
} from "node:child_process";
import { once } from "node:events";
import {
  chmodSync,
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
const hosts: ChildProcessWithoutNullStreams[] = [];
function environment() {
  mkdirSync(".cache/tests", { recursive: true });
  const root = mkdtempSync(resolve(".cache/tests/safety-"));
  roots.push(root);
  const scope = { sessionId: "safety-test", project: resolve(".") };
  const request = (command: string, data: object = {}) =>
    JSON.stringify({ schema: 1, scope, command, ...data });
  function call(command: string, data: object = {}) {
    const result = spawnSync(
      process.execPath,
      ["--experimental-strip-types", "src/archive-cli.ts"],
      {
        encoding: "utf8",
        input: request(command, data),
        env: { ...process.env, XDG_STATE_HOME: root },
      },
    );
    return JSON.parse(result.stdout);
  }
  async function host() {
    const child = spawn(process.execPath, ["tests/support/archive-host.mjs"], {
      env: { ...process.env, XDG_STATE_HOME: root },
      stdio: ["pipe", "pipe", "pipe"],
    });
    hosts.push(child);
    const lines = createInterface({ input: child.stdout })[
      Symbol.asyncIterator
    ]();
    return {
      child,
      async call(command: string, data: object = {}) {
        child.stdin.write(`${request(command, data)}\n`);
        const line = await lines.next();
        if (line.done) throw new Error("host_exited");
        return JSON.parse(JSON.parse(line.value).stdout);
      },
    };
  }
  return { root, scope, request, call, host };
}
afterEach(async () => {
  await Promise.all(
    hosts.splice(0).map(async (child) => {
      if (child.exitCode === null && child.signalCode === null) {
        child.kill();
        await once(child, "exit");
      }
    }),
  );
  roots.splice(0).forEach((root) => {
    rmSync(root, { recursive: true, force: true });
  });
});

test("a live host owns its scope, a competing host cannot mutate it, and a dead host can be recovered", async () => {
  const env = environment();
  const first = await env.host();
  const second = await env.host();
  const status = await first.call("status");
  expect(status.ok).toBe(true);
  expect(
    (
      await second.call("capture", {
        uuid: "blocked",
        door: "response",
        message: {
          type: "assistant",
          role: "assistant",
          content: [{ type: "text", text: "must not be written" }],
        },
      })
    ).code,
  ).toBe("scope_busy");
  first.child.kill("SIGKILL");
  await once(first.child, "exit");
  expect((await second.call("status")).ok).toBe(true);
  const scopeRoot = resolve(env.root, "claude-percy", status.scopeId);
  expect(readdirSync(resolve(scopeRoot, "sources"))).toEqual([]);
  expect(
    JSON.parse(readFileSync(resolve(scopeRoot, "owner.json"), "utf8")).hostPid,
  ).toBe(second.child.pid);
});

test.each(["unchanged", "changed"])(
  "dead-host pending plans require fresh %s history before reuse",
  async (history) => {
    const env = environment();
    const first = await env.host();
    const messages = [
      {
        role: "assistant",
        text: "Completed evidence\n".repeat(100),
        toolUses: [],
      },
      { role: "assistant", text: "Other evidence\n".repeat(200), toolUses: [] },
      { role: "user", text: "Current work\n".repeat(12000), toolUses: [] },
    ];
    for (const [i, message] of messages.entries())
      expect(
        (
          await first.call("capture", {
            uuid: `takeover-${i}`,
            door: "response",
            message: {
              type: message.role,
              role: message.role,
              content: [{ type: "text", text: message.text }],
            },
          })
        ).ok,
      ).toBe(true);
    const index = await first.call("index", { messages });
    const id = index.rows[0].id;
    expect(
      (
        await first.call("plan", {
          messages,
          digest: index.digest,
          from: id,
          to: id,
          note: "Completed.",
        })
      ).ok,
    ).toBe(true);
    first.child.kill("SIGKILL");
    await once(first.child, "exit");
    const second = await env.host();
    expect((await second.call("status")).reconciliationRequired).toBe(true);
    expect((await second.call("read", { id })).text).toBe(messages[0].text);
    if (history === "changed") messages[0].text += "changed";
    expect((await second.call("reconcile", { messages })).ok).toBe(true);
    expect((await second.call("status")).reconciliationRequired).toBe(false);
    const applied = await second.call("apply", { messages });
    expect(applied.ok).toBe(history === "unchanged");
    if (history === "changed") expect(applied.code).toBe("no_plan");
  },
);

test("an exclusive transaction blocks another helper and recovers after the holder is killed", async () => {
  const env = environment();
  const holder = spawn(
    process.execPath,
    [
      "--experimental-strip-types",
      "tests/support/archive-lock-holder.mjs",
      JSON.stringify(env.scope),
    ],
    {
      env: { ...process.env, XDG_STATE_HOME: env.root },
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
  hosts.push(holder);
  const ready = await Promise.race([
    once(holder.stdout, "data"),
    once(holder, "exit").then(() => {
      throw new Error("lock_holder_exited");
    }),
  ]);
  expect(String(ready[0])).toBe("locked\n");
  expect(env.call("status").code).toBe("transaction_busy");
  holder.kill("SIGKILL");
  await once(holder, "exit");
  expect(env.call("status").ok).toBe(true);
});

test("PID equality cannot adopt an active lease from a different process start", () => {
  const env = environment();
  const status = env.call("status");
  const path = resolve(env.root, "claude-percy", status.scopeId, "owner.json");
  const owner = JSON.parse(readFileSync(path, "utf8"));
  writeFileSync(
    path,
    JSON.stringify({ ...owner, hostStartedAt: "a different process start" }),
  );
  expect(env.call("status").code).toBe("recovery_required");
  expect(JSON.parse(readFileSync(path, "utf8")).hostStartedAt).toBe(
    "a different process start",
  );
});

test("an abandoned recovery gate fails closed instead of racing to remove it", () => {
  const env = environment();
  const status = env.call("status");
  const path = resolve(
    env.root,
    "claude-percy",
    status.scopeId,
    "recovery.lock",
  );
  const dead = spawnSync(process.execPath, ["--version"]);
  writeFileSync(
    path,
    JSON.stringify({ pid: dead.pid, nonce: "interrupted-recovery" }),
    { mode: 0o600 },
  );
  expect(env.call("capture", { uuid: "must-not-capture" }).code).toBe(
    "recovery_required",
  );
  expect(JSON.parse(readFileSync(path, "utf8")).nonce).toBe(
    "interrupted-recovery",
  );
});

test("every owned directory and durable file is private, and symlink state paths cannot escape the archive", () => {
  const env = environment();
  const capture = env.call("capture", {
    uuid: "private",
    door: "response",
    message: {
      type: "assistant",
      role: "assistant",
      content: [{ type: "text", text: "private evidence" }],
    },
  });
  expect(capture.ok).toBe(true);
  const root = resolve(env.root, "claude-percy");
  function privateTree(path: string) {
    const stat = statSync(path);
    expect(stat.mode & 0o077).toBe(0);
    if (stat.isDirectory())
      for (const name of readdirSync(path)) privateTree(resolve(path, name));
  }
  chmodSync(root, 0o777);
  chmodSync(
    resolve(root, capture.id.slice(0, 24), "sources", `${capture.id}.json`),
    0o644,
  );
  expect(env.call("read", { id: capture.id }).text).toBe("private evidence");
  privateTree(root);
  const outside = resolve(env.root, "outside");
  mkdirSync(outside);
  const scopeId = capture.id.slice(0, 24);
  rmSync(resolve(root, scopeId, "sources"), { recursive: true });
  symlinkSync(outside, resolve(root, scopeId, "sources"));
  expect(
    env.call("capture", {
      uuid: "escape",
      door: "response",
      message: {
        type: "assistant",
        role: "assistant",
        content: [{ type: "text", text: "must not escape" }],
      },
    }).ok,
  ).toBe(false);
  expect(readdirSync(outside)).toEqual([]);
});
