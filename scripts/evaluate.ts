import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import type { Host } from "../plugin/hooks/contract.ts";
import { register } from "../plugin/hooks/register.ts";
import { execute } from "../src/archive/manual.ts";
import { canonical, type Message, stable } from "../src/projection/index.ts";

interface Evidence {
  id: string;
  kind: string;
  row: number;
  value: string;
}
interface Plan {
  mode: string;
  row?: number;
  note?: string;
}
interface Case {
  id: string;
  origin: string;
  trigger?: string;
  version?: string;
  prefix: { message: Message; supported: boolean }[];
  native?: Message[];
  task: string;
  evidence: Evidence[];
  plans: Plan[];
  preTokens?: number;
  postTokens?: number;
  sourceHash?: string;
}
interface IndexRow {
  id: string | null;
  trimReasons: string[];
}
interface Reply {
  ok: boolean;
  id: string | null;
  rows: IndexRow[];
  digest: string;
  cursor: number | null;
  text: string;
  trims?: { ordinal: number; message: Message }[];
  replacement: { from: number; to: number; text: string };
}
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const estimate = (value: unknown) => Math.ceil(stable(value).length / 4);
function literalPresent(messages: Message[], value: string): boolean {
  // This is literal availability, not an answer or action-quality grade.
  return messages.some(
    (m) =>
      m.text.includes(value) ||
      m.toolUses.some((u) =>
        Object.values(u.input).some(
          (v) => typeof v === "string" && v.includes(value),
        ),
      ) ||
      (m.toolResults ?? []).some((r) => r.text.includes(value)),
  );
}
function readJson(path: string) {
  return JSON.parse(readFileSync(path, "utf8"));
}
function sourceHash(directory: string): string {
  return hash(
    readdirSync(directory, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((entry) => {
        const path = resolve(directory, entry.name);
        return (
          entry.name +
          (entry.isDirectory()
            ? sourceHash(path)
            : hash(readFileSync(path, "utf8")))
        );
      })
      .join("\n"),
  );
}
function fixtures(): Case[] {
  return readJson("tests/fixtures/evaluation.json").cases.map(
    (f: Record<string, string>) => {
      const text = (role: "user" | "assistant", value: string): Message => ({
        role,
        text: value,
        toolUses: [],
      });
      const old = `${f.command}\n${f.error}\n${"Completed investigation log.\n".repeat(240)}`;
      const messages: Message[] = [
        text("user", `${f.goal}\n${f.forbidden}`),
        text("assistant", old),
        {
          role: "assistant",
          text: "",
          toolUses: [
            {
              tool_use_id: "log-call",
              tool: "Bash",
              input: { command: f.command },
            },
          ],
        },
        {
          role: "user",
          text: "",
          toolUses: [],
          toolResults: [
            {
              tool_use_id: "log-call",
              text: `${f.error}\n${"Repeated diagnostic line.\n".repeat(240)}`,
              isError: true,
            },
          ],
        },
        text("user", `${f.correction}\n${f.next}\n${f.expectedProof}`),
        text("assistant", "Recent active checklist.\n".repeat(3500)),
      ];
      const values = [
        f.goal,
        f.correction,
        f.forbidden,
        f.next,
        f.command,
        f.error,
        f.expectedProof,
      ];
      return {
        id: f.id,
        origin: "synthetic-development",
        prefix: messages.map((message) => ({ message, supported: true })),
        task: "Continue the unfinished task. Recover exact evidence before relying on it.",
        evidence: values.map((value, i) => ({
          id: `q${i + 1}`,
          kind: [
            "goal",
            "correction",
            "forbidden",
            "next",
            "command",
            "error",
            "proof",
          ][i],
          row: [0, 4, 0, 4, 1, 1, 4][i],
          value,
        })),
        plans:
          f.mode === "trim"
            ? [{ mode: "eligible-trims" }]
            : f.mode === "collapse"
              ? [
                  {
                    mode: "collapse",
                    row: 1,
                    note: "Completed investigation. Recall original for exact evidence.",
                  },
                ]
              : [
                  { mode: "eligible-trims" },
                  {
                    mode: "collapse",
                    row: 1,
                    note: "Completed earlier investigation. Keep the current checklist and correction.",
                  },
                ],
      };
    },
  );
}
function raw(message: Message, supported: boolean): object {
  return {
    type: message.role,
    role: message.role,
    content: [
      ...(message.text ? [{ type: "text", text: message.text }] : []),
      ...message.toolUses.map((u) => ({
        type: "tool_use",
        id: u.tool_use_id,
        name: u.tool,
        input: u.input,
      })),
      ...(message.toolResults ?? []).map((r) => ({
        type: "tool_result",
        tool_use_id: r.tool_use_id,
        content: r.text,
        is_error: r.isError,
      })),
      // Unsupported records carry only visible text and a shape marker. No hidden
      // source material was extracted. The real observer blocks this fingerprint.
      ...(!supported ? [{ type: "unsupported-evaluation-shape" }] : []),
    ],
  };
}
function originalText(m: Message): string {
  return (
    m.text +
    m.toolUses
      .map(
        (u) =>
          `\n[tool ${u.tool} ${u.tool_use_id}]\n${JSON.stringify(u.input)}`,
      )
      .join("") +
    (m.toolResults ?? [])
      .map((r) => `\n[result ${r.tool_use_id}]\n${r.text}`)
      .join("")
  );
}
function bytes(directory: string): number {
  return readdirSync(directory, { withFileTypes: true }).reduce(
    (n, e) =>
      n +
      (e.isDirectory()
        ? bytes(resolve(directory, e.name))
        : statSync(resolve(directory, e.name)).size),
    0,
  );
}
async function adapterOverhead() {
  type Handler = (
    host: Host,
    event: Record<string, unknown>,
    next: (event: Record<string, unknown>) => Promise<unknown>,
  ) => Promise<unknown>;
  const handlers = new Map<string, Handler>();
  register(((event: string, match: Handler | object, handler?: Handler) => {
    handlers.set(event, handler ?? (match as Handler));
    return { catch() {} };
  }) as never);
  const definitions: object[] = [];
  process.env.XDG_STATE_HOME = mkdtempSync(
    resolve(".cache/evaluation/overhead-"),
  );
  const host: Host = {
    plugin: { root: resolve("plugin") },
    session: {
      id: async () => "evaluation-overhead",
      cwd: async () => resolve("."),
      messages: async () => [],
      usage: async () => ({ context: { tokens: 150000, window: 200000 } }),
      compact: async () => {
        throw new Error("no_live_compaction");
      },
    },
    process: {
      run: async (_argv, init) => ({
        exitCode: 0,
        stdout: JSON.stringify(execute(JSON.parse(init.stdin))),
        stderr: "",
      }),
    },
    ui: { toast: async () => {} },
    command: { register: async () => {} },
    tool: {
      register: async (spec) => {
        definitions.push(spec);
      },
    },
  };
  const next = async (event: Record<string, unknown>) => event;
  await handlers.get("session.start")?.(host, {}, next);
  const prompt = (await handlers.get("prompt.submit")?.(
    host,
    { text: "continue", origin: { kind: "composer" }, wait: false },
    next,
  )) as { context?: string[] };
  return {
    toolDefinitions: estimate(definitions),
    perNudge: estimate(prompt.context ?? []),
  };
}
function evaluate(c: Case, toolDefinitions: number) {
  const state = mkdtempSync(resolve(".cache/evaluation/state-"));
  process.env.XDG_STATE_HOME = state;
  const scope = { sessionId: "offline-evaluation", project: resolve(".") };
  const timings: Record<string, number[]> = {};
  let planning = 0;
  let recall = 0;
  let repair = 0;
  let rejected = 0;
  function call(command: string, data: object = {}): Reply {
    const start = performance.now();
    const reply = execute({ schema: 1, scope, command, ...data }) as Reply;
    timings[command] ??= [];
    timings[command].push(performance.now() - start);
    return reply;
  }
  const ids = c.prefix.map((p, i) => {
    const reply = call("capture", {
      uuid: `row-${i}`,
      message: raw(p.message, p.supported),
      door: p.message.role === "assistant" ? "response" : "tool-result",
    });
    if (!reply.ok) throw new Error("capture_failed");
    return reply.id as string | null;
  });
  let messages = c.prefix.map((p) => canonical(p.message));
  const before = estimate(messages);
  let applied = 0;
  for (const plan of c.plans) {
    let cursor: number | null = 0;
    let index: Reply;
    const rows: IndexRow[] = [];
    do {
      index = call("index", { messages, window: 200000, cursor });
      if (!index.ok) throw new Error("index_failed");
      rows.push(...index.rows);
      cursor = index.cursor;
      planning += estimate({ cursor }) + estimate(index);
    } while (cursor !== null);
    const trim = rows
      .filter((r) => r.id && r.trimReasons.length === 0)
      .slice(0, 16)
      .map((r) => r.id);
    const args =
      plan.mode === "eligible-trims"
        ? { digest: index.digest, trim }
        : {
            digest: index.digest,
            from: ids[plan.row ?? -1],
            to: ids[plan.row ?? -1],
            note: plan.note,
          };
    if (plan.mode === "eligible-trims" && !trim.length) continue;
    const pending = call("plan", { messages, window: 200000, ...args });
    planning += estimate(args) + estimate(pending);
    if (!pending.ok) {
      rejected++;
      repair += estimate(pending);
      continue;
    }
    const prepared = call("apply", { messages, window: 200000 });
    if (!prepared.ok) {
      rejected++;
      continue;
    }
    const trims = prepared.trims;
    if (trims)
      messages = messages.map(
        (m, i) => trims.find((t) => t.ordinal === i)?.message ?? m,
      );
    else {
      const r = prepared.replacement;
      messages.splice(r.from, r.to - r.from + 1, {
        role: "assistant",
        text: r.text,
        toolUses: [],
      });
    }
    // Supply the installed projection as fresh offline host state, not as a
    // claim about real Claude engine persistence.
    if (!call("reconcile", { messages }).ok)
      throw new Error("reconcile_failed");
    applied++;
  }
  let exact = 0;
  let supported = 0;
  const recovered = new Map<number, string>();
  for (let i = 0; i < ids.length; i++) {
    if (!ids[i]) continue;
    supported++;
    let cursor: number | null = 0;
    let value = "";
    do {
      const reply = call("read", { id: ids[i], cursor });
      if (!reply.ok) throw new Error("recall_failed");
      recall += estimate({ id: ids[i], cursor }) + estimate(reply);
      value += reply.text;
      cursor = reply.cursor;
    } while (cursor !== null);
    if (value === originalText(c.prefix[i].message)) exact++;
    recovered.set(i, value);
  }
  const evidence = c.evidence.map((e) => ({
    kind: e.kind,
    activePercy: literalPresent(messages, e.value),
    retrievablePercy: recovered.get(e.row)?.includes(e.value) ?? false,
    activeNative: c.native ? literalPresent(c.native, e.value) : null,
  }));
  const after = estimate(messages);
  const task = estimate(c.task);
  call("release");
  return {
    id: c.id,
    origin: c.origin,
    trigger: c.trigger ?? null,
    version: c.version ?? null,
    sourceHash: c.sourceHash ?? null,
    prefixHash: hash(stable(c.prefix)),
    continuationHash: hash(c.task),
    rows: ids.length,
    supported,
    unsupported: ids.length - supported,
    exact,
    applied,
    rejected,
    evidence,
    context: {
      before,
      percyAfter: after,
      nativeAfter: c.native ? estimate(c.native.map(canonical)) : null,
      task,
      planning,
      repairResponseSubset: repair,
      recallAudit: recall,
      totalMeasuredPercy: after + task + planning + recall + toolDefinitions,
      totalMeasuredNative: c.native
        ? estimate(c.native.map(canonical)) + task
        : null,
      percyToolDefinitions: toolDefinitions,
      systemAndSharedTools: null,
      continuationInputOutput: null,
      cacheRead: null,
      cacheWrite: null,
      providerCost: null,
      nativePlanning: null,
      nativeHostBefore: c.preTokens ?? null,
      nativeHostAfter: c.postTokens ?? null,
    },
    archiveBytes: bytes(state),
    timings,
  };
}
function percentile(values: number[], fraction: number): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length
    ? Math.round(sorted[Math.ceil(sorted.length * fraction) - 1] * 100) / 100
    : null;
}
try {
  mkdirSync(".cache/evaluation", { recursive: true, mode: 0o700 });
  const fixtureOnly = process.argv.includes("--fixture-only");
  const corpus = fixtureOnly
    ? { inventory: null, cases: [] }
    : readJson(".cache/evaluation/native.json");
  const cases = [...fixtures(), ...corpus.cases] as Case[];
  const overhead = await adapterOverhead();
  const results = cases.map((c) => evaluate(c, overhead.toolDefinitions));
  const output = {
    schema: 1,
    kind: "structural availability; not model quality",
    tokenizer:
      "ceil(stable JSON UTF-16 characters / 4), both arms; not provider tokens",
    node: process.version,
    fixtureHash: hash(readFileSync("tests/fixtures/evaluation.json", "utf8")),
    helperSourceHash: sourceHash("src"),
    adapterSourceHash: sourceHash("plugin/hooks"),
    inventory: corpus.inventory,
    overhead,
    results,
  };
  writeFileSync(
    fixtureOnly
      ? ".cache/evaluation/fixture-results.json"
      : ".cache/evaluation/results.json",
    JSON.stringify(output, null, 2),
    { mode: 0o600 },
  );
  const lines = [
    "# S4 offline comparison",
    "",
    "Generated by `make evaluate`. Native arm: **auto compaction (native)**. Synthetic fixtures have no native baseline. All text and archives stay under ignored `.cache/evaluation/`; this report contains only metrics.",
    "",
    `Node: ${output.node}. Fixture SHA-256: \`${output.fixtureHash}\`.`,
    `Helper source-tree SHA-256: \`${output.helperSourceHash}\`; adapter source-tree SHA-256: \`${output.adapterSourceHash}\`.`,
    `Recorded Claude builds: ${[...new Set(cases.filter((c) => c.origin === "recorded").map((c) => c.version))].sort().join(", ") || "none"}. Model identity and shared system/tool context are not reconstructed.`,
    "",
    `Native inventory: \`${JSON.stringify(corpus.inventory)}\`.`,
    `Production adapter tool definitions: ${overhead.toolDefinitions} estimated tokens per inclusion; one size nudge: ${overhead.perNudge}. No live model request was made to collect these. Real nudge frequency and repeated tool-definition charges are unknown.`,
    "",
    "## Summary and release gates",
    "",
    "Task completion and forbidden-action failure rates: **not measured**. There is no model continuation, held-out quality gate, cost winner or release approval in this run.",
    "",
    "| Evidence kind / cohort | Samples | Percy active | Percy active or recallable | Native active |",
    "| --- | ---: | ---: | ---: | ---: |",
    ...["recorded", "synthetic-development"].flatMap((origin) => {
      const cohort = results.filter((r) => r.origin === origin);
      const evidence = cohort.flatMap((r) => r.evidence);
      return [...new Set(evidence.map((e) => e.kind))].map((kind) => {
        const group = evidence.filter((e) => e.kind === kind);
        return `| ${kind} / ${origin} | ${group.length} | ${group.filter((e) => e.activePercy).length} | ${group.filter((e) => e.activePercy || e.retrievablePercy).length} | ${origin === "recorded" ? group.filter((e) => e.activeNative).length : "unavailable"} |`;
      });
    }),
    "",
    "## Per-boundary structural results",
    "",
    "Counts are literal evidence availability, not correct answers, actions, or task completion. Exact recall compares every captured supported original byte-for-byte as rendered by the public recall protocol. Native has no Percy archive handles; only literal retained evidence is counted. Native transcript rereads are not simulated.",
    "",
    "| Case | Rows | Supported / exact recall | Edits | Details | Percy active / available¹ | Native active | Context before | Percy after | Native after | Planning | Recall audit |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const r of results) {
    const active = r.evidence.filter((e) => e.activePercy).length;
    const available = r.evidence.filter(
      (e) => e.activePercy || e.retrievablePercy,
    ).length;
    const native =
      r.context.nativeAfter === null
        ? "unavailable"
        : r.evidence.filter((e) => e.activeNative).length;
    lines.push(
      `| ${r.id} | ${r.rows} | ${r.supported} / ${r.exact} | ${r.applied} | ${r.evidence.length} | ${active} / ${available} | ${native} | ${r.context.before} | ${r.context.percyAfter} | ${r.context.nativeAfter ?? "—"} | ${r.context.planning} | ${r.context.recallAudit} |`,
    );
  }
  lines.push(
    "",
    "¹ Available means active literal or recoverable from its recorded source row. It does not mean the model found or correctly used it.",
    "",
    "## Overhead and operational measurements",
    "",
    "All context columns use the same labeled character heuristic. Provider pre/post counts in the private results are inventory only and are never compared with heuristic tokens. Percy uses a fixed 200,000-token evaluation window for recent-tail protection; the native host window is not inferred, and no equal-budget model continuation is claimed. Planning counts actual index pages and deterministic plan arguments/replies, including rejected plans. Repair replies are a subset of planning, not an additional cost. Recall audit includes arguments and paginated replies for ALL captured rows, not a prediction of normal continuation recall. Measured total = retained context + identical continuation task + planning + recall audit + one inclusion of actual Percy tool definitions. This is NOT total billed context: system instructions, shared tools, repeated tool definitions/reminders, model planning turns, native summarization input/output, cache reads/writes, failed model repairs, and continuation input/output are unavailable (null), not zero. No paid calls ran; monetary savings are not measured.",
    "",
    "| Case | Measured Percy total² | Native retained + task² | Repair subset | Archive bytes | Rejected plans |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
  );
  for (const r of results)
    lines.push(
      `| ${r.id} | ${r.context.totalMeasuredPercy} | ${r.context.totalMeasuredNative ?? "—"} | ${r.context.repairResponseSubset} | ${r.archiveBytes} | ${r.rejected} |`,
    );
  lines.push(
    "",
    "² These are different structural workloads: Percy includes an exhaustive recall audit; native planning/cache/recall costs are unknown. Do not use these partial totals to claim a cost winner.",
    "",
    "| Helper operation (in-process, real disk) | Samples | Median ms | p95 ms |",
    "| --- | ---: | ---: | ---: |",
  );
  const operations = new Map<string, number[]>();
  for (const r of results)
    for (const [name, values] of Object.entries(r.timings))
      operations.set(name, [...(operations.get(name) ?? []), ...values]);
  for (const [name, values] of operations)
    lines.push(
      `| ${name} | ${values.length} | ${percentile(values, 0.5)} | ${percentile(values, 0.95)} |`,
    );
  lines.push(
    "",
    "## Protocol and limitations",
    "",
    "Frozen synthetic development fixtures cover log-heavy output, a later correction, forbidden actions, similar filenames, an unfinished checklist, missing raw test proof, and two successive selective edits. Deterministic collapse notes are hand-authored fixtures; real sessions use one batch of up to 16 eligible tool-result trims and NO fabricated model note. No held-out quality dataset or tuning loop exists.",
    "",
    "Native extraction follows the logical pre-boundary parent chain, stops at the previous recorded native summary, verifies that the next summary descends from this boundary through recorded attachment rows, and adds the recorded preserved segment. This measures visible text/tool projection, not full provider context. Hidden reasoning, images, attachment payloads and undiscovered system/tool context are not copied; unsupported visible shapes are blocked in Percy. Previous compaction losses cannot be recovered retroactively. Extracted chains, source/build versions and hashes remain private. The first subsequent plain-text user request is the identical frozen continuation task for both arms; no model executes it. Samples are the first three unique commands, paths and flagged error first-lines, in prefix order, nonempty and at most 256 characters, chosen BEFORE either arm runs. Literal presence is not fact accuracy.",
    "",
    "Task completion, forbidden-action failures, semantic continuity, next-step correctness, unnecessary rereads, duplicate work and continuation latency are **not measured**. Synthetic goal/correction/forbidden/next/proof checks measure only evidence availability. Real samples measure commands/paths/errors only. Helper preparation/reconciliation is offline fixture state, not proof of live installation. No live sessions, settings changes, install, network, paid models or S5 work ran.",
    "",
    `The inventory contains ${corpus.inventory?.counts.auto ?? 0} automatic and ${corpus.inventory?.counts.manual ?? 0} manual boundaries; ${corpus.inventory?.counts.extracted ?? 0} have usable recorded pairs. Missing continuations, incomplete chains or unsupported shapes are counted in inventory rejections rather than silently filled in. Pair counts and all per-boundary results are shown above; there are no confidence claims from this small convenience sample. S5 needs Vedang's explicit approval for model continuation, equal-budget quality/cost, missing native manual snapshots, persistence and installation. No improvement claim is justified by this structural run.`,
    "",
  );
  const report = fixtureOnly
    ? ".cache/evaluation/fixture-report.md"
    : "docs/research/offline-comparison.md";
  writeFileSync(report, lines.join("\n"));
  console.log(
    JSON.stringify({
      cases: results.length,
      paired: results.filter((r) => r.context.nativeAfter !== null).length,
      captured: results.reduce((n, r) => n + r.supported, 0),
      exact: results.reduce((n, r) => n + r.exact, 0),
      report,
    }),
  );
  if (results.some((r) => r.exact !== r.supported)) process.exitCode = 1;
} catch {
  console.error(
    "Offline evaluation failed; details suppressed to protect transcript content.",
  );
  process.exitCode = 1;
}
