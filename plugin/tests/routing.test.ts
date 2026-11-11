import { expect, test } from "claude-code/testing";

test("no plan delegates native compaction and subagents bypass the helper", async ($, on) => {
  let helperCalls = 0;
  let nativeCalls = 0;
  on("session.id", () => ({ value: "offline-session" }));
  on("session.cwd", () => ({ value: "/offline-project" }));
  on("process.run", () => {
    helperCalls++;
    return {
      value: {
        exitCode: 0,
        stdout: '{"ok":false,"code":"no_plan"}',
        stderr: "",
      },
    };
  });
  on("session.compact", () => {
    nativeCalls++;
    return {
      messages: [{ role: "assistant", text: "native sentinel", toolUses: [] }],
    };
  });
  const result = await $.session.compact({ trigger: "auto", messages: [] });
  expect(result.messages[0].text).toBe("native sentinel");
  await $.session.compact({
    trigger: "manual",
    agentId: "subagent",
    messages: [],
  });
  expect(nativeCalls).toBe(2);
  expect(helperCalls).toBe(1);
});

test("installed command dispatch reaches the separate compaction handler; planning does not compact", async ($, on) => {
  // These are transport replies, not durable archive proof. The real helper
  // round trip is owned by tests/adapter.test.ts outside this sandbox.
  const commands: string[] = [];
  let nativeCalls = 0;
  on("session.id", () => ({ value: "offline-session" }));
  on("session.cwd", () => ({ value: "/offline-project" }));
  on("session.messages", () => ({
    value: [{ role: "assistant", text: "old", toolUses: [] }],
  }));
  on("session.usage", () => ({ value: { context: { window: 200000 } } }));
  on("process.run", (_$, e) => {
    const request = JSON.parse(e.init.stdin);
    commands.push(request.command);
    const reply =
      request.command === "status"
        ? { ok: true, pendingPlan: "transport-plan" }
        : request.command === "apply"
          ? {
              ok: true,
              replacement: { from: 0, to: 0, text: "transport note" },
            }
          : { ok: true };
    return {
      value: { exitCode: 0, stdout: JSON.stringify(reply), stderr: "" },
    };
  });
  on("session.compact", () => {
    nativeCalls++;
    return {
      messages: [{ role: "assistant", text: "native sentinel", toolUses: [] }],
    };
  });
  on("turn.complete", () => ({ text: "" }));
  on("ui.toast", () => ({ value: undefined }));
  const plan = await $.tool.call({
    tool: "mcp__percy__percy_plan",
    digest: "digest",
    from: "id",
    to: "id",
    note: "done",
  });
  expect(JSON.parse(plan.result).ok).toBe(true);
  expect(commands).toEqual(["plan"]);
  const answer = await $.command.run({ command: "percy-apply", args: "" });
  expect(commands).toEqual(["plan", "status"]);
  expect(answer.text).toContain("end of the next turn");
  await $.turn.complete({
    turnId: "t",
    answer: "",
    durationMs: 0,
    isAborted: false,
    usage: null,
  });
  expect(commands).toEqual(["plan", "status"]);
  await $.turn.complete({
    turnId: "t2",
    answer: "",
    durationMs: 0,
    isAborted: false,
    usage: null,
  });
  expect(commands).toEqual(["plan", "status", "reconcile"]);
  // The offline kit dispatches plugin compact() arguments without constructing
  // an engine transcript. Check the real replacement contract separately.
  expect(nativeCalls).toBe(1);
  const boundary = await $.session.compact({
    trigger: "manual",
    messages: [{ role: "assistant", text: "old", toolUses: [] }],
  });
  expect(commands).toEqual(["plan", "status", "reconcile", "apply"]);
  expect(boundary.messages[0].text).toBe("transport note");
  expect(nativeCalls).toBe(1);
});
