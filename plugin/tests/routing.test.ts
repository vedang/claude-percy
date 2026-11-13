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
    calls++;
    return {
      value: {
        exitCode: 0,
        stdout:
          '{"ok":true,"matches":[{"id":"transport-id","preview":"needle"}],"cursor":null}',
        stderr: "",
      },
    };
  });
  const reply = await $.tool.call({
    tool: "mcp__percy__percy_recall",
    query: "needle",
  });
  expect(JSON.parse(String(reply.result)).matches[0].id).toBe("transport-id");
  const denied = await $.tool.call({
    tool: "mcp__percy__percy_recall",
    query: "needle",
    agentId: "child",
  });
  expect(JSON.parse(String(denied.result)).code).toBe("unavailable_scope");
  expect(calls).toBe(1);
});

test("oversized helper output is a recall error rather than fabricated evidence", async ($, on) => {
  on("session.id", () => ({ value: "synthetic-session" }));
  on("session.cwd", () => ({ value: "/synthetic-project" }));
  on("process.run", () => ({
    value: { exitCode: 0, stdout: "{".repeat(12001), stderr: "" },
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
