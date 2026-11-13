import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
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
  const save = (rows: unknown[], tail = "") =>
    writeFileSync(
      path,
      rows.map((r) => JSON.stringify(r)).join("\n") + "\n" + tail,
    );
  return { root, scope, path, row, call, save };
}

describe("native archive public helper boundary", () => {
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
