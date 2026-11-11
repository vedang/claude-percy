import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { resolve } from "node:path";
import { afterEach, expect, test } from "vitest";
import type { Host } from "../plugin/hooks/contract.ts";
import { register } from "../plugin/hooks/register.ts";

type Message = Awaited<ReturnType<Host["session"]["messages"]>>[number];
type Input = Record<string, unknown>;
interface Result {
  messages?: Message[];
  text?: string;
  result?: string;
  [key: string]: unknown;
}
type Next = (input: Input) => Promise<Result>;
type Handler = (host: Host, input: Input, next: Next) => Promise<Result>;
const roots: string[] = [];
afterEach(() => {
  roots.splice(0).forEach((root) => {
    rmSync(root, { recursive: true, force: true });
  });
});

async function harness(planRange = true) {
  mkdirSync(".cache/tests", { recursive: true });
  const root = mkdtempSync(resolve(".cache/tests/adapter-"));
  roots.push(root);
  const handlers = new Map<string, { match: Input; run: Handler }[]>();
  const on = (event: string, matchOrRun: Input | Handler, run?: Handler) => {
    const match = run ? (matchOrRun as Input) : {};
    const fn = run ?? (matchOrRun as Handler);
    handlers.set(event, [...(handlers.get(event) ?? []), { match, run: fn }]);
    return { catch() {} };
  };
  register(on as never);
  const state = {
    sessionId: "adapter-session",
    compactCalls: 0,
    nativeCalls: 0,
    failArchive: false,
    failUsage: false,
    usage: { context: { window: 200000 } } as Awaited<
      ReturnType<Host["session"]["usage"]>
    >,
    usageArgs: [] as unknown[],
    pauseApply: undefined as
      | { entered(): void; wait: Promise<void> }
      | undefined,
    messages: [
      {
        role: "assistant",
        text: `Old command: rg 'needle-713' src\n${"complete\n".repeat(150)}`,
        toolUses: [],
        handle: "old-engine-handle",
      },
      {
        role: "assistant",
        text: "Other completed work\n".repeat(200),
        toolUses: [],
        handle: "other-engine-handle",
      },
      {
        role: "user",
        text: "Current user instruction\n".repeat(9000),
        toolUses: [],
        handle: "tail-engine-handle",
      },
    ] as Message[],
  };
  const host: Host = {
    plugin: { root: resolve("plugin") },
    session: {
      id: async () => state.sessionId,
      cwd: async () => resolve("."),
      messages: async () => state.messages,
      usage: async (args) => {
        state.usageArgs.push(args);
        if (state.failUsage) throw new Error("usage unavailable");
        return state.usage;
      },
      compact: async () => {
        state.compactCalls++;
        const result = await dispatch("session.compact", {
          trigger: "plugin",
          messages: state.messages,
        });
        if (result.messages) state.messages = result.messages;
        return result;
      },
    },
    tool: { register: async () => {} },
    command: { register: async () => {} },
    ui: { toast: async () => {} },
    process: {
      run: async (argv, init) => {
        expect(argv).toEqual([
          "node",
          `${resolve("plugin")}/helper/archive-cli.js`,
        ]);
        if (state.failArchive)
          return { exitCode: 1, stdout: "truncated-invalid-json", stderr: "" };
        const child = spawnSync(
          process.execPath,
          ["--experimental-strip-types", "src/archive-cli.ts"],
          {
            encoding: "utf8",
            input: init.stdin,
            env: { ...process.env, XDG_STATE_HOME: root },
          },
        );
        if (JSON.parse(init.stdin).command === "apply" && state.pauseApply) {
          state.pauseApply.entered();
          await state.pauseApply.wait;
        }
        return {
          exitCode: child.status ?? 1,
          stdout: child.stdout,
          stderr: child.stderr,
        };
      },
    },
  };
  async function dispatch(event: string, input: Input): Promise<Result> {
    const chain = (handlers.get(event) ?? []).filter(({ match }) =>
      Object.entries(match).every(([key, value]) => input[key] === value),
    );
    const next = async (i: number, e: Input): Promise<Result> => {
      if (i < chain.length)
        return chain[i].run(host, e, (value) => next(i + 1, value));
      if (event !== "session.compact") return e;
      state.nativeCalls++;
      return {
        messages: [
          { role: "assistant", text: "native delegated", toolUses: [] },
        ],
      };
    };
    return next(0, input);
  }
  await dispatch("session.start", {
    cwd: resolve("."),
    surface: null,
    isInteractive: false,
  });
  for (const [i, m] of state.messages.entries())
    await dispatch("session.append", {
      uuid: `source-${i}`,
      door: i === 2 ? "prompt" : "response",
      message: {
        type: m.role,
        role: m.role,
        content: [{ type: "text", text: m.text }],
      },
    });
  const index = JSON.parse(
    String(
      (await dispatch("tool.call", { tool: "mcp__percy__percy_index" })).result,
    ),
  );
  const id = index.rows[0].id;
  if (!planRange) return { dispatch, state, id, root };
  const plan = JSON.parse(
    String(
      (
        await dispatch("tool.call", {
          tool: "mcp__percy__percy_plan",
          digest: index.digest,
          from: id,
          to: id,
          note: "Investigation complete. Recall for the exact command.",
        })
      ).result,
    ),
  );
  expect(plan.ok).toBe(true);
  expect(state.compactCalls).toBe(0);
  return { dispatch, state, id, root };
}

test.each([
  [200000, undefined, undefined, 139999, false],
  [200000, undefined, undefined, 140000, true],
  [1000000, undefined, undefined, 199999, false],
  [1000000, undefined, undefined, 200000, true],
  [200000, 100000, undefined, 69999, false],
  [200000, 100000, undefined, 70000, true],
  [200000, 100000, 60000, 41999, false],
  [200000, 100000, 60000, 42000, true],
  [undefined, undefined, undefined, 55999, false],
  [undefined, undefined, undefined, 56000, true],
])(
  "size nudge window=%s raw=%s auto=%s tokens=%s due=%s",
  async (window, rawMaxTokens, autoCompactThreshold, tokens, due) => {
    const { dispatch, state } = await harness(false);
    state.usage = {
      context: {
        window,
        tokens,
        breakdown: rawMaxTokens
          ? { rawMaxTokens, autoCompactThreshold }
          : undefined,
      },
    };
    const reply = await dispatch("prompt.submit", {
      text: "Continue current work",
      origin: { kind: "composer" },
      context: ["Existing context"],
      wait: false,
    });
    expect(reply.text).toBe("Continue current work");
    expect(reply.context).toEqual(
      due
        ? ["Existing context", expect.stringContaining("percy_index")]
        : ["Existing context"],
    );
    expect(state.usageArgs.at(-1)).toEqual({ breakdown: "summary" });
    expect(state.compactCalls).toBe(0);
  },
);

test("nudges defer queued input, tolerate unknown usage, throttle by 50k and reset on lifecycle changes", async () => {
  const { dispatch, state } = await harness(false);
  const prompt = {
    text: "User priority",
    wait: false,
    origin: { kind: "composer" },
  };
  state.usage = { context: { window: 200000, tokens: 140000 } };
  expect(
    (await dispatch("prompt.submit", { ...prompt, turnId: "running" })).context,
  ).toBeUndefined();
  expect(
    (await dispatch("prompt.submit", { ...prompt, wait: true })).context,
  ).toBeUndefined();
  expect(
    (await dispatch("prompt.submit", { ...prompt, origin: { kind: "plugin" } }))
      .context,
  ).toBeUndefined();
  expect((await dispatch("prompt.submit", prompt)).context).toEqual([
    expect.stringContaining("140000"),
  ]);
  state.usage.context!.tokens = 189999;
  expect((await dispatch("prompt.submit", prompt)).context).toBeUndefined();
  state.usage.context!.tokens = 190000;
  expect((await dispatch("prompt.submit", prompt)).context).toHaveLength(1);
  state.failUsage = true;
  expect((await dispatch("prompt.submit", prompt)).text).toBe(prompt.text);
  state.failUsage = false;
  state.usage = { context: { window: 200000 } };
  expect((await dispatch("prompt.submit", prompt)).context).toBeUndefined();
  state.usage.context!.tokens = Number.NaN;
  expect((await dispatch("prompt.submit", prompt)).context).toBeUndefined();
  await dispatch("classic.SessionStart", { source: "clear" });
  state.usage.context!.tokens = 140000;
  expect((await dispatch("prompt.submit", prompt)).context).toHaveLength(1);
  expect(state.compactCalls).toBe(0);
});

test("an observed installed edit rearms a size nudge without another 50k growth", async () => {
  const { dispatch, state } = await harness();
  const prompt = {
    text: "Continue",
    wait: false,
    origin: { kind: "composer" },
  };
  state.usage = { context: { window: 200000, tokens: 140000 } };
  expect((await dispatch("prompt.submit", prompt)).context).toHaveLength(1);
  await dispatch("command.run", { command: "percy-apply", args: "" });
  await dispatch("turn.complete", { turnId: "apply" });
  // Preparation alone does not rearm: only a later history observation does.
  expect((await dispatch("prompt.submit", prompt)).context).toBeUndefined();
  await dispatch("turn.complete", { turnId: "observe" });
  expect((await dispatch("prompt.submit", prompt)).context).toHaveLength(1);
  await dispatch("turn.complete", { turnId: "observe-again" });
  expect((await dispatch("prompt.submit", prompt)).context).toBeUndefined();
});

test("trim batches rebuild only result rows while retaining fresh call and tail handles", async () => {
  const { dispatch, state } = await harness(false);
  const cycles: Message[] = [];
  for (let i = 0; i < 2; i++) {
    const uses = [0, 1].map((j) => ({
      tool_use_id: `batch-${i}-${j}`,
      tool: "Bash",
      input: { command: `inspect-${j}` },
    }));
    cycles.push(
      {
        role: "assistant",
        text: "Completed inspection",
        toolUses: uses,
        handle: `call-${i}`,
      },
      {
        role: "user",
        text: "",
        toolUses: [],
        toolResults: uses.map((u) => ({
          tool_use_id: u.tool_use_id,
          text: "completed output ".repeat(200),
          isError: i === 1,
        })),
        handle: `result-${i}`,
      },
    );
  }
  for (const [i, m] of cycles.entries())
    await dispatch("session.append", {
      uuid: `cycle-${i}`,
      door: m.role === "user" ? "tool-result" : "response",
      message: {
        type: m.role,
        role: m.role,
        content: [
          ...(m.text ? [{ type: "text", text: m.text }] : []),
          ...m.toolUses.map((u) => ({
            type: "tool_use",
            id: u.tool_use_id,
            name: u.tool,
            input: u.input,
          })),
          ...(m.toolResults ?? []).map((r) => ({
            type: "tool_result",
            tool_use_id: r.tool_use_id,
            content: r.text,
            is_error: r.isError,
          })),
        ],
      },
    });
  state.messages = [...cycles, ...state.messages];
  const before = structuredClone(state.messages);
  const index = JSON.parse(
    String(
      (await dispatch("tool.call", { tool: "mcp__percy__percy_index" })).result,
    ),
  );
  const planned = JSON.parse(
    String(
      (
        await dispatch("tool.call", {
          tool: "mcp__percy__percy_plan",
          digest: index.digest,
          trim: [index.rows[1].id, index.rows[3].id],
        })
      ).result,
    ),
  );
  expect(planned.ok).toBe(true);
  await dispatch("command.run", { command: "percy-apply", args: "" });
  await dispatch("turn.complete", { turnId: "trim-batch" });
  expect(state.nativeCalls).toBe(0);
  expect(state.messages).toHaveLength(7);
  for (const i of [0, 2, 4, 5, 6]) expect(state.messages[i]).toEqual(before[i]);
  for (const i of [1, 3]) {
    expect(state.messages[i].handle).toBeUndefined();
    expect(state.messages[i].toolResults?.map((r) => r.tool_use_id)).toEqual(
      cycles[i].toolResults?.map((r) => r.tool_use_id),
    );
    expect(
      state.messages[i].toolResults?.every((r) =>
        r.text.includes("percy_recall"),
      ),
    ).toBe(true);
  }
});

test("production adapter plans without compaction, then applies once at the next turn boundary and recalls from the real helper", async () => {
  const { dispatch, state, id } = await harness();
  const answer = await dispatch("command.run", {
    command: "percy-apply",
    args: "",
  });
  expect(answer.text).toContain("end of the next turn");
  expect(state.compactCalls).toBe(0);
  await dispatch("turn.complete", { turnId: "done" });
  await dispatch("turn.complete", { turnId: "another" });
  expect(state.compactCalls).toBe(1);
  const status = await dispatch("command.run", {
    command: "percy-status",
    args: "",
  });
  expect(JSON.parse(String(status.text)).archive.lastOutcome.outcome).toBe(
    "installed",
  );
  expect(state.nativeCalls).toBe(0);
  expect(state.messages).toHaveLength(3);
  expect(state.messages[0].text).toContain("Percy note");
  expect(state.messages[1].handle).toBe("other-engine-handle");
  expect(state.messages[2].handle).toBe("tail-engine-handle");
  const recall = JSON.parse(
    String(
      (await dispatch("tool.call", { tool: "mcp__percy__percy_recall", id }))
        .result,
    ),
  );
  expect(recall.text).toContain("rg 'needle-713' src\n");
  await dispatch("session.compact", {
    trigger: "auto",
    messages: state.messages,
  });
  expect(state.nativeCalls).toBe(1);
});

test.each(["resume", "clear", "fork"])(
  "%s releases the old scope and resets an armed request without inheriting old originals",
  async (source) => {
    const { dispatch, state, id, root } = await harness();
    const oldScope = id.slice(0, 24);
    await dispatch("command.run", { command: "percy-apply", args: "" });
    await dispatch("session.end", {
      reason: source === "fork" ? "resume" : source,
      sessionId: state.sessionId,
      resume: { id: state.sessionId },
    });
    const owner = JSON.parse(
      readFileSync(
        resolve(root, "claude-percy", oldScope, "owner.json"),
        "utf8",
      ),
    );
    expect(owner.active).toBe(false);
    state.sessionId = `new-${source}`;
    if (source === "clear") state.messages = [];
    await dispatch("classic.SessionStart", { source });
    await dispatch("turn.complete", { turnId: "new-session" });
    expect(state.compactCalls).toBe(0);
    const index = JSON.parse(
      String(
        (await dispatch("tool.call", { tool: "mcp__percy__percy_index" }))
          .result,
      ),
    );
    expect(index.ok).toBe(true);
    expect(index.scopeId).not.toBe(oldScope);
    expect(
      index.rows.every((row: { id: string | null }) => row.id === null),
    ).toBe(true);
    expect(
      readdirSync(resolve(root, "claude-percy", index.scopeId, "sources")),
    ).toEqual([]);
    const recall = JSON.parse(
      String(
        (await dispatch("tool.call", { tool: "mcp__percy__percy_recall", id }))
          .result,
      ),
    );
    expect(recall.code).toBe("cross_scope_or_invalid_id");
  },
);

test("an uncertain resumed preparation disables selective work but leaves exact recall available", async () => {
  const { dispatch, state, id } = await harness();
  await dispatch("command.run", { command: "percy-apply", args: "" });
  await dispatch("turn.complete", { turnId: "apply" });
  await dispatch("session.end", {
    reason: "resume",
    sessionId: state.sessionId,
    resume: { id: state.sessionId },
  });
  state.messages[0].text = "different resumed prefix";
  await dispatch("classic.SessionStart", { source: "resume" });
  const status = await dispatch("command.run", {
    command: "percy-status",
    args: "",
  });
  expect(JSON.parse(String(status.text)).archive.lastOutcome.outcome).toBe(
    "uncertain",
  );
  const index = JSON.parse(
    String(
      (await dispatch("tool.call", { tool: "mcp__percy__percy_index" })).result,
    ),
  );
  expect(index.ok).toBe(false);
  const recalled = JSON.parse(
    String(
      (await dispatch("tool.call", { tool: "mcp__percy__percy_recall", id }))
        .result,
    ),
  );
  expect(recalled.text).toContain("rg 'needle-713' src\n");
  await dispatch("session.compact", {
    trigger: "auto",
    messages: state.messages,
  });
  expect(state.nativeCalls).toBe(1);
});

test("a lifecycle transition cannot return a replacement prepared by an in-flight old scope", async () => {
  const { dispatch, state } = await harness();
  let entered!: () => void;
  let release!: () => void;
  const ready = new Promise<void>((resolve) => {
    entered = resolve;
  });
  state.pauseApply = {
    entered,
    wait: new Promise<void>((resolve) => {
      release = resolve;
    }),
  };
  await dispatch("command.run", { command: "percy-apply", args: "" });
  const turn = dispatch("turn.complete", { turnId: "old-scope" });
  await ready;
  await dispatch("session.end", {
    reason: "clear",
    sessionId: state.sessionId,
    resume: { id: state.sessionId },
  });
  state.sessionId = "after-inflight-clear";
  state.messages = [];
  await dispatch("classic.SessionStart", { source: "clear" });
  const apply = await dispatch("command.run", {
    command: "percy-apply",
    args: "",
  });
  expect(apply.text).toContain("No pending Percy plan");
  release();
  await turn;
  expect(
    state.messages.some((message) => message.text.includes("Percy note")),
  ).toBe(false);
  await dispatch("turn.complete", { turnId: "new-scope" });
  expect(state.compactCalls).toBe(1);
});

test.each(["stale", "archive"])(
  "armed %s failure delegates native and does not retry on the next boundary",
  async (failure) => {
    const { dispatch, state } = await harness();
    await dispatch("command.run", { command: "percy-apply", args: "" });
    if (failure === "stale")
      state.messages.push({
        role: "user",
        text: "New user correction",
        toolUses: [],
        handle: "new-handle",
      });
    else state.failArchive = true;
    await dispatch("turn.complete", { turnId: "done" });
    expect(state.nativeCalls).toBe(1);
    expect(state.messages[0].text).toBe("native delegated");
    await dispatch("turn.complete", { turnId: "another" });
    expect(state.compactCalls).toBe(1);
  },
);
