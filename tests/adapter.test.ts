import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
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

async function harness() {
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
    compactCalls: 0,
    nativeCalls: 0,
    failArchive: false,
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
      id: async () => "adapter-session",
      cwd: async () => resolve("."),
      messages: async () => state.messages,
      usage: async () => ({ context: { window: 200000 } }),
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
  return { dispatch, state, id };
}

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
