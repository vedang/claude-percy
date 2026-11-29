import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

mkdirSync(".cache/tests", { recursive: true });
function setup() {
  const root = mkdtempSync(resolve(".cache/tests/native-"));
  const scope = { sessionId: "synthetic-native", project: root };
  const path = `${root}/transcript.jsonl`;
  const row = (uuid: string, content: unknown, role = "user", extra = {}) => ({
    type: role,
    uuid,
    sessionId: scope.sessionId,
    message: { role, content },
    ...extra,
  });
  const call = (data: object, hook = false) => {
    const p = spawnSync(
      process.execPath,
      ["--experimental-strip-types", "src/native-cli.ts"],
      {
        encoding: "utf8",
        input: JSON.stringify(hook ? data : { schema: 1, scope, ...data }),
        env: { ...process.env, XDG_STATE_HOME: root },
      },
    );
    return hook
      ? { stdout: p.stdout, stderr: p.stderr, status: p.status }
      : JSON.parse(p.stdout);
  };
  const crash = (boundary: string, data: object) =>
    spawnSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "tests/support/archive-crash.mjs",
        boundary,
      ],
      {
        encoding: "utf8",
        input: JSON.stringify({ schema: 1, scope, ...data }),
        env: { ...process.env, XDG_STATE_HOME: root },
      },
    );
  const save = (rows: unknown[], tail = "") =>
    writeFileSync(
      path,
      rows.map((r) => JSON.stringify(r)).join("\n") + "\n" + tail,
    );
  return { root, scope, path, row, call, save, crash };
}

describe("native archive public helper boundary", () => {
  it("expires 30-day inactive archives, reports expiry, and permits fresh capture", () => {
    const s = setup();
    s.save([s.row("u1", "old evidence")]);
    const captured = s.call({ command: "capture", transcriptPath: s.path });
    const id = s.call({ command: "recall" }).matches[0].id;
    const root = `${s.root}/claude-percy/native-v1/${captured.scopeId}`;
    writeFileSync(
      `${root}/access.json`,
      JSON.stringify({
        at: new Date(Date.now() - 29 * 86400000).toISOString(),
      }),
    );
    expect(s.call({ command: "recall", id }).text).toBe("old evidence");
    writeFileSync(
      `${root}/access.json`,
      JSON.stringify({
        at: new Date(Date.now() - 31 * 86400000).toISOString(),
      }),
    );
    expect(s.call({ command: "status" }).count).toBe(0);
    expect(s.call({ command: "recall", id })).toMatchObject({
      ok: false,
      code: "evidence_expired",
    });
    expect(
      JSON.parse(readFileSync(`${root}/expired.json`, "utf8")),
    ).toMatchObject({
      complete: true,
      reason: "30 days without archive access",
    });
    s.save([s.row("new", "fresh evidence")]);
    expect(s.call({ command: "capture", transcriptPath: s.path }).count).toBe(
      1,
    );
    expect(s.call({ command: "recall", query: "fresh" }).matches).toHaveLength(
      1,
    );
  });

  it("keeps private modes and refuses symlink state before retention deletes anything", () => {
    const s = setup();
    s.save([s.row("u1", "private evidence")]);
    const captured = s.call({ command: "capture", transcriptPath: s.path });
    const id = s.call({ command: "recall" }).matches[0].id;
    const root = `${s.root}/claude-percy/native-v1/${captured.scopeId}`;
    expect(lstatSync(root).mode & 0o777).toBe(0o700);
    const path = `${root}/sources/${id}.json`;
    expect(lstatSync(path).mode & 0o777).toBe(0o600);
    const outside = `${s.root}/outside.txt`;
    writeFileSync(outside, "DO NOT TOUCH");
    unlinkSync(path);
    symlinkSync(outside, path);
    writeFileSync(
      `${root}/access.json`,
      JSON.stringify({ at: new Date(0).toISOString() }),
    );
    expect(s.call({ command: "status" })).toMatchObject({
      ok: false,
      code: "symlink_state_path",
    });
    expect(readFileSync(outside, "utf8")).toBe("DO NOT TOUCH");
  });

  it("excludes a live writer and reclaims its lock after actual process death", async () => {
    const s = setup();
    s.save([s.row("u1", "safe")]);
    const captured = s.call({ command: "capture", transcriptPath: s.path });
    const root = `${s.root}/claude-percy/native-v1/${captured.scopeId}`;
    const child = spawn(
      process.execPath,
      [
        "--experimental-strip-types",
        "tests/support/archive-lock-holder.mjs",
        root,
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    try {
      await once(child.stdout, "data");
      expect(s.call({ command: "recall" })).toMatchObject({
        ok: false,
        code: "transaction_busy",
      });
    } finally {
      child.kill("SIGKILL");
      await once(child, "exit");
    }
    expect(s.call({ command: "recall" }).matches).toHaveLength(1);
  });

  it.each([
    "sources:temporary",
    "sources/",
    "index.json:temporary",
    "index.json",
  ])(
    "recovers a process killed at durable boundary %s without publishing missing originals",
    (boundary) => {
      const s = setup();
      s.save([s.row("u1", "surviving original")]);
      const p = s.crash(boundary, {
        command: "capture",
        transcriptPath: s.path,
      });
      expect(p.signal).toBe("SIGKILL");
      const catalog = s.call({ command: "recall" });
      expect(catalog.ok).toBe(true);
      expect(catalog.matches).toHaveLength(boundary === "index.json" ? 1 : 0);
      expect(s.call({ command: "capture", transcriptPath: s.path }).count).toBe(
        1,
      );
      const id = s.call({ command: "recall" }).matches[0].id;
      expect(s.call({ command: "recall", id }).text).toBe("surviving original");
    },
  );
  it.each([
    "expired.json:temporary",
    "expired.json",
    "prune_delete",
    "expired_complete",
  ])(
    "finishes interrupted expiry at %s before allowing new evidence",
    (boundary) => {
      const s = setup();
      s.save([s.row("old", "old evidence")]);
      const captured = s.call({ command: "capture", transcriptPath: s.path });
      const id = s.call({ command: "recall" }).matches[0].id;
      const root = `${s.root}/claude-percy/native-v1/${captured.scopeId}`;
      writeFileSync(
        `${root}/access.json`,
        JSON.stringify({ at: new Date(0).toISOString() }),
      );
      expect(s.crash(boundary, { command: "status" }).signal).toBe("SIGKILL");
      expect(s.call({ command: "status" }).count).toBe(0);
      expect(s.call({ command: "recall", id })).toMatchObject({
        ok: false,
        code: "evidence_expired",
      });
      s.save([s.row("new", "new evidence")]);
      expect(s.call({ command: "capture", transcriptPath: s.path }).count).toBe(
        1,
      );
      const fresh = s.call({ command: "recall" }).matches[0].id;
      expect(s.call({ command: "recall", id: fresh }).text).toBe(
        "new evidence",
      );
    },
  );

  it("captures immutable originals, restores a locator, and exhausts exact Unicode pages", () => {
    const s = setup();
    const original = 'original α 🦊 \\"\n'.repeat(1500) + "last";
    s.save([
      s.row("u1", "latest task"),
      s.row(
        "a1",
        [
          {
            type: "tool_use",
            id: "call1",
            name: "Read",
            input: { file_path: "fixture.log" },
          },
        ],
        "assistant",
      ),
      s.row("r1", [
        {
          type: "tool_result",
          tool_use_id: "call1",
          content: original,
          is_error: true,
        },
      ]),
    ]);
    const captured = s.call({ command: "capture", transcriptPath: s.path });
    expect(captured).toMatchObject({
      ok: true,
      count: 3,
      incomplete: false,
      unsupported: 0,
    });
    const search = s.call({ command: "recall", query: "original α" });
    expect(search.matches).toHaveLength(1);
    let cursor: number | null = 0;
    let recovered = "";
    let pages = 0;
    do {
      const page = s.call({
        command: "recall",
        id: search.matches[0].id,
        cursor,
      });
      expect(page).toMatchObject({
        ok: true,
        row: "r1",
        role: "user",
        kind: "tool_result_error",
        toolId: "call1",
      });
      expect(Buffer.byteLength(JSON.stringify(page))).toBeLessThan(12000);
      expect(page.text.split("\n").length).toBeLessThanOrEqual(150);
      recovered += page.text;
      cursor = page.cursor;
      pages++;
    } while (cursor !== null);
    expect(pages).toBeGreaterThan(1);
    expect(recovered).toBe(original);
    expect(s.call({ command: "capture", transcriptPath: s.path }).count).toBe(
      3,
    );
    const hook = s.call(
      {
        hook_event_name: "SessionStart",
        source: "resume",
        session_id: s.scope.sessionId,
        cwd: s.root,
      },
      true,
    );
    expect(hook.status).toBe(0);
    expect(hook.stdout).toContain(captured.scopeId);
    expect(hook.stdout.length).toBeLessThan(1000);
  });

  it("archives only visible blocks in this main session, reports partial coverage, and preserves earlier captures", () => {
    const s = setup();
    s.save(
      [
        s.row(
          "a1",
          [
            {
              type: "thinking",
              thinking: "SECRET_THINKING",
              signature: "SECRET_SIG",
            },
            { type: "text", text: "visible" },
          ],
          "assistant",
        ),
        s.row("u1", [
          {
            type: "tool_result",
            tool_use_id: "c",
            content: [
              { type: "image", data: "SECRET_IMAGE" },
              { type: "text", text: "visible output" },
            ],
          },
        ]),
        s.row("side", "SECRET_SIDE", "user", { isSidechain: true }),
        s.row("other", "SECRET_OTHER", "user", { sessionId: "other" }),
        { type: "api-request-blob", content: "SECRET_API" },
      ],
      '{"partial":',
    );
    expect(
      s.call({ command: "capture", transcriptPath: s.path }),
    ).toMatchObject({ ok: true, count: 2, incomplete: true, unsupported: 2 });
    s.save([s.row("new", "new summary")]);
    expect(s.call({ command: "capture", transcriptPath: s.path }).count).toBe(
      3,
    );
    expect(s.call({ command: "recall", query: "SECRET" }).matches).toEqual([]);
    expect(
      s.call({ command: "recall", query: "visible" }).matches,
    ).toHaveLength(2);
    const base = `${s.root}/claude-percy/native-v1`;
    const scope = readdirSync(base)[0];
    const bytes = readdirSync(`${base}/${scope}/sources`)
      .map((f) => readFileSync(`${base}/${scope}/sources/${f}`, "utf8"))
      .join("");
    expect(bytes).not.toContain("SECRET");
  });

  it("pages from the literal in original text and resumes by immutable id", () => {
    const s = setup();
    const prefix = "İ before 🐾 ";
    const suffix = "NeEdLe🦊\nmore";
    s.save([s.row("top", prefix + suffix), s.row("second", "needle again")]);
    s.call({ command: "capture", transcriptPath: s.path });
    const query = { command: "recall", query: "needle" };
    const hits = s.call(query);
    expect(hits).not.toHaveProperty("first_page");
    expect(s.call({ ...query, first_page: false })).toEqual(hits);
    const { first_page, ...rest } = s.call({
      ...query,
      first_page: true,
      max_bytes: 9,
    });
    expect(rest).toEqual(hits);
    const { preview: _preview, ...provenance } = hits.matches[0];
    expect(first_page).toEqual({
      ...provenance,
      text: "NeEdLe",
      cursor: prefix.length + 6,
    });
    const next = s.call({
      command: "recall",
      id: first_page.id,
      cursor: first_page.cursor,
    });
    expect(first_page.text + next.text).toBe(suffix);
    expect(next.cursor).toBeNull();
    expect(
      s.call({ ...query, first_page: true, max_lines: 1 }).first_page.text,
    ).toBe("NeEdLe🦊");
    expect(
      s.call({
        ...query,
        first_page: true,
        scope: { ...s.scope, sessionId: "foreign" },
      }),
    ).toEqual({ ok: true, matches: [], cursor: null, first_page: null });
  });

  it("keeps first pages within text, line and combined transport limits", () => {
    const s = setup();
    const text = `${"\u0001".repeat(120)}token${'"'.repeat(5000)}`;
    s.save([
      ...Array.from({ length: 8 }, (_, i) => s.row(String(i), text)),
      s.row("lines", "marker\n".repeat(200)),
    ]);
    s.call({ command: "capture", transcriptPath: s.path });
    const search = {
      command: "recall",
      first_page: true,
      max_bytes: 9000,
      max_lines: 200,
    };
    const reply = s.call({ ...search, query: "token" });
    expect(reply.matches).toHaveLength(8);
    expect(Buffer.byteLength(JSON.stringify(reply)) + 1).toBeLessThanOrEqual(
      12000,
    );
    expect(reply.first_page.text).toBe(
      text.slice(120, reply.first_page.cursor),
    );
    expect(reply.first_page.text).toMatch(/^token/);
    const lines = s.call({ ...search, query: "marker" }).first_page;
    expect(lines.text.split("\n")).toHaveLength(150);
    expect(lines.cursor).toBe(lines.text.length);
    const single = s.call({ ...search, query: "token", cursor: 7 }).first_page;
    expect(Buffer.byteLength(JSON.stringify(single.text)) - 2).toBe(7999);
    expect(s.call({ ...search, query: "token", max_bytes: 0 })).toEqual({
      ok: false,
      code: "invalid_page_limit",
    });
  });

  it("does not publish a failed snapshot or block native compaction", () => {
    const s = setup();
    s.save([s.row("u1", "safe")]);
    const good = s.call({ command: "capture", transcriptPath: s.path });
    writeFileSync(
      s.path,
      JSON.stringify(s.row("u2", "uncommitted")) + "\nmalformed\n",
    );
    const failed = s.call(
      {
        hook_event_name: "PreCompact",
        session_id: s.scope.sessionId,
        cwd: s.root,
        transcript_path: s.path,
      },
      true,
    );
    expect(failed.status).toBe(0);
    expect(failed.stdout).toBe("");
    expect(failed.stderr).toContain("Percy archive unavailable");
    expect(s.call({ command: "status" })).toMatchObject({
      count: 1,
      scopeId: good.scopeId,
    });
  });

  it("refuses cross-scope handles and detects altered durable evidence", () => {
    const s = setup();
    s.save([s.row("u1", "exact original")]);
    s.call({ command: "capture", transcriptPath: s.path });
    const id = s.call({ command: "recall" }).matches[0].id;
    const other = setup();
    expect(other.call({ command: "recall", id })).toMatchObject({
      ok: false,
      code: "cross_scope_or_invalid_id",
    });
    const base = `${s.root}/claude-percy/native-v1/${id.slice(0, 24)}/sources/${id}.json`;
    const record = JSON.parse(readFileSync(base, "utf8"));
    record.text = "altered";
    writeFileSync(base, JSON.stringify(record));
    expect(s.call({ command: "recall", id })).toMatchObject({
      ok: false,
      code: "source_hash_mismatch",
    });
  });
});
