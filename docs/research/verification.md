# Verification record

Recorded on 2026-11-11 in the claude-percy working copy. The original checks cover research artifacts, tooling, and one external middleware contract. The S1 section adds implementation evidence from offline tests. None establishes live operation or improved task quality.

## Installed Claude contract

```text
$ claude --version
2.1.322 (Claude Code)

$ claude plugin validate docs/research/probe
./register.js hooks: session.compact
./register.js gating hook without .catch: session.compact
./register.js calls: nothing on $
Validation passed

$ claude plugin test docs/research/probe
(pass) installed engine accepts a replacement compaction message list
1 pass
0 fail
```

The validator also prints catalog advice about an icon and marketplace installation. No catalog submission or installation occurred. The probe is not safe for live use. The test returns a selected list directly, without stubbing a native compaction result. It does not resolve a real handle or send a provider request.

The fetched public declaration file has SHA-256 `003efd2eefbfa2ae00735148dc394c95c05965c7daea6c1cfa7af483dac6b6ea`. Source: https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts. Relevant public declarations include:

```ts
export type SessionCompactResult = SessionCompacted | SessionCompactSkipped;
// SessionCompacted.messages: readonly SessionMessage[]
// SessionCompactInput.messages: readonly SessionMessage[]
// A retained message's handle maps to the engine's whole message.
// A message without a handle is built from its role, text, and tool blocks.
```

This is a summary of the fetched schema, not an exported declaration from the installed binary. The installed offline result supplies separate evidence. A later approved interactive load must export the build's own declarations before release.

## Scaffold checks

`make format` passed. `make check` passed the frozen dependency check, formatting, lint, TypeScript, Knip, duplicate detection, and tagref. `make test` passed two release-tooling tests. Its property selector found no files and exited zero by explicit policy. No property, integration, continuity, or paid-model test is claimed.

`pnpm run build` passed before the final documentation commit. It compiled the version-only scaffold and staged its package. No mod bundle was built. The matching template was TypeScript, not the initially considered Go alternative. Jeeves created the new lockfile after the service dependencies were removed.

## Architecture artifacts

`make diagrams` generated six Excalidraw scenes and rendered six PNGs through an isolated headless Brave profile. Google Chrome is absent on this host, so the renderer now detects Brave, Chrome, or Chromium instead of assuming one path. All six PNGs were visually inspected. No existing browser session was attached.

`make docs` embedded six PNGs into each self-contained HTML page. The generated pages are ignored because they are about 1 MB each. Source HTML, PNGs, scenes, and generator scripts are tracked. Diagram 1 shows current evidence. Diagrams 2–6 are explicitly labeled proposals.

## S1 implementation evidence (2026-11-11)

S1 adds the `plugin` directory and the Node archive helper. The plugin ID is `percy`, because the installed validator reserves the `claude-` prefix. The product name remains claude-percy.

`make format`, `make check`, and `make test` pass after the S1 implementation. The suite contains 16 tests across three files: two release-tooling tests, eleven real helper-process tests, and three adapter/helper tests. The property selector remains empty. It supplies no product proof.

The helper tests recover exact text after a selective replacement. They reject changed history, split tool cycles, protected or recent rows, missing originals, and ambiguous unsupported content. Additional regression tests first failed on escaped JSON pagination, UTF-8 characters split across stdin chunks, unsupported rows borrowing a text-only identity, and recall-wrapper overhead. All now pass. Tests keep their archives in ignored `.cache/tests` folders.

The adapter tests use the production registration function and real helper processes. A supplied host boundary carries the fresh engine handles. These tests prove one-shot deferred dispatch, archive preparation before replacement, exact old-command recall, and native delegation after stale-plan or archive failures. They do not resolve handles inside a live Claude conversation.

`make plugin-test` passes `claude plugin validate plugin` and two offline installed tests on Claude Code 2.1.322. The validator reports one catalog-only warning for a missing icon. It reports explicit `.catch` handlers for the gating hooks. The tests prove native delegation, subagent bypass, deferred command dispatch, and acceptance of an explicit replacement-message event.

The installed runner rejects compaction from `command.run`. S1 records the exact diagnostic and the approved `turn.complete` deferral in `docs/implementation-s1.md`. The offline kit does not create engine messages for a plugin-initiated compaction request. Its test separates request routing from an explicitly supplied compaction event. Natural command-to-turn delivery, real handle resolution, and host installation remain live gates.

`pnpm run build` passes and stages the helper under ignored `plugin/helper`. A direct invocation of the compiled helper returns `ok: true` for `status`. That smoke invocation uses a repo-local `.cache/packaging-smoke` state root. No plugin load or installation occurs.

## S1 review: repeated unit runs

Jeeves reported one failure in the large Unicode recall test after `make check`. Two later runs passed. The original failure log was not retained, so its exact cause is not established.

Review runs did not reproduce that failure. The original suite passed alongside `make check`, in three parallel suites, and in six parallel suites. The recall test took 2.57 to 3.13 seconds in the parallel runs. Vitest 5 checks elapsed time against its default five-second deadline after a synchronous test returns. Repeated helper process startup left this test exposed to transient load.

The fixture now uses 101 newline records instead of 1,800. It still contains more than 64 KiB of UTF-8 text. The test also requires a continuation page at the 100-line limit. Every page still passes through a real helper process. No timeout, production code, or test coverage limit changed. Temporarily removing streaming UTF-8 decoding still makes the reduced fixture fail exact recovery. The decoder was restored before all final runs.

Ten consecutive full unit runs each passed all 16 tests. The recall test took 1.126 to 1.164 seconds. Another full unit run passed alongside `make check`, with the recall test at 1.154 seconds. A final `make test` passed all 16 tests and the empty property selector. `make format` and `make check` also passed.

Local logs and JSON reports remain under ignored `.cache/s1-review`. Files named `baseline-*` record review runs before the fixture change. Files named `fixed-sequential-1` through `fixed-sequential-10` record the ten consecutive runs. Files named `fixed-load-*` record the concurrent run. `utf8-mutation.log` records the deliberate decoder regression. These results reduce the timing risk but do not prove the cause of the unrecorded original failure.

## S2 implementation evidence (2026-11-11)

S2 adds host ownership, short writer locks, reconciliation of prepared replacements, lifecycle isolation, private filesystem checks and 30-day inactive retention. The implementation remains offline-only and awaits review. See `docs/implementation-s2.md` for the chronological checkpoints and decisions.

Jeeves reproduced a five-second timeout in the escaped-preview test three times at `980f11a9`. The worker measured 25 real helper processes per operation before and after that storage change. Mean status latency rose from 59.6 to 87.8 ms. Capture rose from 69.2 to 96.6 ms. Parent identity lookup averaged 1.53 ms, so it did not explain most of the increase.

The repair removes disk flushes for temporary process locks and repeated writes of unchanged active leases. Atomic hard links still publish complete lock records. Archive evidence still uses durable writes. New private directories also flush their parent entries once. The original test deadline and pagination fixture remain unchanged.

After the latency repair alone, ten consecutive `make test` runs passed all 21 tests. Another run passed alongside `make check`. After the complete S2 implementation, ten more consecutive `make test` runs passed all 56 tests across five files. Final unit-suite durations were 19.05–20.31 seconds. Another final run passed alongside `make check` at 19.83 seconds. A fresh final latency sample averaged 72.6 ms for status and 82.5 ms for capture. Its S1 comparison averaged 64.1/74.8 ms. These are local timing samples, not a general performance guarantee.

Real helper tests now kill ordinary Node fixtures after actual file flushes and commits. The matrix covers sources, pending plans, plan consumption, preparation receipts, host-edit state and observation records. A prepared plan never replays after consumption. Fresh ordered history prefixes classify installation, non-installation and uncertainty. Uncertainty blocks selective work but leaves exact read/search available. Real parent processes prove exclusion of a live competing host and fresh-history checks after host death.

Adapter tests cover clear, resume and fork scope isolation, lease release, reset of armed intent, and an in-flight old response across clear. They also prove later observation of a replacement through the supplied host boundary. The installed validator requires module-level functions for helpers that receive `$`. The adapter follows that restriction. These tests do not prove natural event delivery inside a live conversation.

Retention tests exercise 29- and 31-day inactivity, old active leases, a real dead host, busy writers and unresolved intent. They refuse caller-supplied paths and out-of-root scope, directory and file symlinks. They also refuse hard-linked files. Outside bytes and permissions stay unchanged. SIGKILL cases cover incomplete expiry records, partial deletion and completed deletion. Expired recall reports `archived evidence expired after 30 days`. Private expiry records retain the scope, reason, count and time.

Final `make format`, `make check`, `pnpm run build` and `make plugin-test` pass. The installed suite passes both transport tests on Claude Code 2.1.322. The catalog icon warning remains. The property selector is empty and supplies no product proof. Logs remain under ignored `.cache/s2-review/`, including `final-test-01.log` through `final-test-10.log` and `final-concurrent-{check,test}.log`.

## S3 implementation evidence (2026-11-11)

S3 adds batched tool-output trims, size-based planning nudges and plan limits. The candidate remains offline-only. See [S3 decisions and evidence](../implementation-s3.md) for defaults, commit IDs and test ownership.

The real helper suite proves exact archived output remains recoverable after trim preparation. It checks completed protocol pairs, exact 999/1,000-token savings limits, invalid batches, missing originals and the 20,000-token multi-row collapse cap. A regression test proves unchanged array brackets cannot count as savings. Another proves application retains a detected small-window recent budget.

Adapter tests retain fresh handles for calls and untouched rows. They preserve result IDs and error flags across a batch. Nudge tests cover the 70-percent threshold, the 200,000-token ceiling, smaller exposed boundaries and the conservative unknown-window assumption. They also cover missing usage, queued input, the 50,000-token interval and rearming after observed installation. No reminder starts a model turn.

Ten consecutive `make test` commands each passed all 82 tests. Unit-suite durations ranged from 28.50 to 45.12 seconds. Logs are `.cache/s3-review/final-test-01.log` through `.cache/s3-review/final-test-10.log`. The property selector remains empty. No generated-property coverage is claimed.

`make format`, `make check`, `pnpm run build` and `make plugin-test` pass. The installed suite passes three tests on Claude Code 2.1.322. Its new prompt test proves free summary usage and prompt-context attachment through installed middleware. It does not measure live native auto-compaction timing. The catalog icon warning remains.

A benchmark used 25 real Node helper invocations per command before and after S3. Mean status latency changed from 67.1 to 68.1 ms. Mean capture latency changed from 76.3 to 76.8 ms. Logs remain at `.cache/s3-review/before-timing.log` and `.cache/s3-review/after-timing.log`. These local samples do not establish large-history planning performance.

## S4 offline comparison evidence (2026-11-11)

S4 adds `make evaluate`, a scanner for recorded native compaction, and three synthetic development cases. See [S4 implementation](../implementation-s4.md) and [the generated report](offline-comparison.md).

The scanner found 26 automatic native boundaries and no manual `/compact` boundaries. Two lack a later recorded continuation request. The report pairs the remaining 24 prefixes with their recorded native summaries and preserved segments. Jeeves approved the automatic baseline after the worker reported the distinction. No native summary was invented.

Real-session Percy runs use one deterministic batch of eligible tool-result trims. All 18,073 captured real-session originals round-trip exactly through public recall. Three synthetic cases add 18 exact round trips. The real prefixes contain 2,584 unsupported visible rows without recall handles.

A fixed sampling rule selects 152 earlier commands, paths, and error first-lines. Percy retains or can recall all 152. Native projections contain 11 literally. These are text-availability counts, not semantic accuracy or task-continuity scores. Native transcript rereads are not measured.

One Percy batch retains far more visible context than native automatic compaction. Both arms use the same character estimate. The report counts planning, exhaustive recall, archive bytes, and actual adapter descriptions. Cache usage, model continuation, native summarization cost, and total billing remain unavailable. No cost or quality improvement is claimed.

`make format` and `make check` pass. Four `make test` runs each pass all 84 tests across six files. `pnpm run build` and `make plugin-test` also pass. The installed suite passes three offline tests on Claude Code 2.1.322. Its catalog icon warning remains. The property selector remains empty. The new tests cover evaluator accounting and transcript extraction, not another copy of product protocol tests. `make evaluate` completes end to end on the frozen corpus. One earlier supervised invocation reached a 600-second tool limit. A fresh invocation completed with a 1,200-second limit. No product timeout changed.

Private data and logs stay under ignored `.cache/evaluation/`. The report contains only counts, metrics, build versions, and hashes. Hidden reasoning and unsupported payloads never enter the extracted text. No `~/.claude` file changed.

## Not performed through S4

Through S4, no Claude conversation, paid API call, live compaction, resume test, local plugin installation, configuration edit, push, remote operation, or publication occurred. The S4 comparison is structural and offline. The approved S5 work below supersedes only the live-evaluation exclusions.

## S5 live evidence (2026-11-13)

The [registered plan](live-evaluation-plan.md) was committed as `56d1c858` before paid work. The [live report](live-evaluation.md) records two synthetic scenario pairs, an authorized Percy A repair/rerun, and a minimal event probe. Claude Code was 2.1.323. The worker did not upgrade it. The model was `claude-sonnet-5-5` through alias `sonnet`, with effort `low`.

The original Percy A plan failed twice with `stale_projection`. Commit `bd613154` repairs the rejection of empty assistant projections from thinking-only suffix rows. The regression failed before the fix. Real helper tests now cover plan/apply acceptance, exact old-evidence recall, and exclusion of hidden marker bytes. Existing changed-prefix, human-input, and unrelated-tool rejections remain. Added cases reject unobserved visible assistant text and empty user input.

`make format`, `make check`, and `make test` passed after the repair, with 86 tests across six files. `pnpm run build` and `make plugin-test` passed. The installed suite passed three tests. Validation passed with 19 existing test-fixture type warnings and one icon warning. No installed-build declaration export was produced. The property selector remains empty.

All five coding continuations passed their deterministic scenario assertions, including both native arms, the original Percy fallback, and the repaired Percy paths. Independent final runs compared protected bytes with the frozen originals. Each Percy history returned an exact first page of archived command/error evidence through the live recall tool. Full-original live pagination was not exercised. One original-A search returned a handled `transaction_busy` response.

The command-only `/percy-apply` print run did not fire `turn.complete`. A minimal probe proved that normal print-mode model turns do fire it. Direct B `/compact` wrote a selective preparation receipt and a reduced host boundary count. However, its durable observation was `not_installed` and restarted provider context stayed large. The installed selective-history and 20-percent durable-reduction gates failed. The plugin-disabled B resume passed its coding assertions but did not prove selective persistence.

Claude reported USD 1.7672726 across 23 completed processes. Every process carried `--max-budget-usd`. The private ledger preserved cumulative session totals and charged only positive increments. There were no unresolved reservations. All scenarios and inspected transcripts were synthetic. No real conversation text entered prompts or committed artifacts.

The verdict is no installation. The [install guide](../install.md) documents a conditional local marketplace procedure. Its preview manifest passed validation only. No installation, catalog registration, manual `~/.claude` edit, dependency installation, tool upgrade, push, or publication occurred. Normal Claude session transcript writes occurred as approved.
