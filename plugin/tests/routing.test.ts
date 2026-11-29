import { expect, test } from "claude-code/testing";

test("installed recall transport returns bounded helper evidence and refuses subagent scope", async ($, on) => {
  let calls = 0;
  on("session.id", () => ({ value: "synthetic-session" }));
  on("session.cwd", () => ({ value: "/synthetic-project" }));
  on("process.run", (_$, e) => {
    const request = JSON.parse(e.init?.stdin ?? "null");
    expect(request.scope).toEqual({
      sessionId: "synthetic-session",
      project: "/synthetic-project",
    });
    expect(request.command).toBe("recall");
    expect(request.query).toBe("needle");
    expect(request.first_page).toBe(true);
    expect(request.max_bytes).toBe(80);
    expect(request.max_lines).toBe(2);
    calls++;
    return {
      value: {
        exitCode: 0,
        isStdoutTruncated: false,
        isStderrTruncated: false,
        stdout:
          '{"ok":true,"matches":[{"id":"transport-id","preview":"needle"}],"cursor":null,"first_page":{"id":"transport-id","text":"needle","cursor":12}}',
        stderr: "",
      },
    };
  });
  const reply = await $.tool.call({
    tool: "mcp__percy__percy_recall",
    query: "needle",
    first_page: true,
    max_bytes: 80,
    max_lines: 2,
    scope: { sessionId: "other", project: "/other" },
  });
  expect(JSON.parse(String(reply.result)).first_page).toEqual({
    id: "transport-id",
    text: "needle",
    cursor: 12,
  });
  const denied = await $.tool.call({
    tool: "mcp__percy__percy_recall",
    query: "needle",
    first_page: true,
    agentId: "child",
  });
  expect(JSON.parse(String(denied.result)).code).toBe("unavailable_scope");
  expect(calls).toBe(1);
});

test("oversized helper output is a recall error rather than fabricated evidence", async ($, on) => {
  on("session.id", () => ({ value: "synthetic-session" }));
  on("session.cwd", () => ({ value: "/synthetic-project" }));
  on("process.run", () => ({
    value: {
      exitCode: 0,
      stdout: "{".repeat(12001),
      stderr: "",
      isStdoutTruncated: false,
      isStderrTruncated: false,
    },
  }));
  const reply = await $.tool.call({
    tool: "mcp__percy__percy_recall",
    id: "synthetic-id",
  });
  expect(JSON.parse(String(reply.result))).toEqual({
    ok: false,
    code: "helper_unavailable",
  });
});
