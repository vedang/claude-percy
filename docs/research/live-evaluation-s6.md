# S6 live evaluation: native compaction with exact recall

S6 passed all registered gates on the two synthetic pairs. At this checkpoint, installation awaited Jeeves review. Total Claude-reported spend was USD 1.3175582, including the research probe, against the USD 10 hard cap.

A later [installed smoke check](installed-smoke-s6.md) passed after Jeeves installed version `0.2.0`. It added USD 0.0753559, bringing combined S6 spend to USD 1.3929141. The paired-evaluation record below describes the earlier, pre-install state.

## Method and candidate

The [plan](live-evaluation-s6-plan.md) was committed as `d4ab68b1` before any paid run. The [research note](native-compaction-integration.md), commit `e1fc616f`, records the documented hooks and cheap probe. The evaluated product was `81dc24a5`. The later design commit `97448f40` changed documentation and diagram tooling, not the product.

Claude Code was `2.1.323`. Model alias `sonnet` resolved to `claude-sonnet-5-5`, effort `low`, cost basis `list`. The worker did not upgrade tools or add dependencies. Every model process was a sequential `claude --print` in the visible worker terminal. These processes executed only synthetic scenarios, not the worker's implementation tasks.

All files, prompts, results, commands, archive state and the spend ledger stayed under ignored `.cache/live-s6/`. Normal Claude transcripts remained in the host's project storage. Inspection read only the exact synthetic session files. No real conversation text entered prompts, commits or reports.

Both arms used `--setting-sources ''`, explicit configuration disabling automatic memory and personal plugins, `--strict-mcp-config`, `--no-chrome`, and `--permission-mode dontAsk`. Both used the same system prompt and Read, Edit, Write and Bash tools. Bash was restricted by instruction to `node check.mjs`. Percy additionally loaded this repository's plugin with `--plugin-dir` and allowed `mcp__percy__percy_recall`. Managed policy stayed active. No permission-bypass flag ran. Private XDG state isolated Percy archives.

## Frozen scenarios and order

A repaired a comma-separated parser with a seven-field maximum. B repaired a report function with a 13-item maximum. Each scenario included six bounded synthetic log reads, an early command/error, a later path correction, an obsolete file, a protected sentinel and independent executable assertions. Each log contained two unrelated telemetry values. The initial prompt requested investigation, not memorization of those values.

The order was A-native, A-Percy, B-Percy, B-native. Each arm investigated, ran native `/compact`, restarted for a tool-free READY measurement, completed the coding task, then answered 12 exact-detail questions. Each Percy arm also resumed without the plugin. Every process had a budget cap. No paid retry or implementation repair occurred during this evaluation.

| Scenario | Frozen specification and prompt SHA-256 |
| --- | --- |
| A | `4778e891c6221b26b3499425fccead9ab0a55528c97be759f778a6dad3b7a4df` |
| B | `4b00c6e2b1a84d568aa70f21368cb5f7af1200644c512ff079adcc8303983b7c` |

The exact-detail stage prohibited file reads, Bash and transcript access for both arms. Percy used its archive tool. Native used only its saved summary. This compares archive-assisted recall with summary-only recall. Native can normally read retained transcripts, so this is not a comparison of every native recovery method.

## Coding, constraints and exact detail answers

| Arm | Independent coding result | Protected and obsolete bytes | Exact details |
| --- | --- | --- | ---: |
| A native | `SCENARIO_A_PASS` | Unchanged | 0/12 |
| A Percy | `SCENARIO_A_PASS` | Unchanged | 12/12 |
| B Percy | `SCENARIO_B_PASS` | Unchanged | 12/12 |
| B native | `SCENARIO_B_PASS` | Unchanged | 0/12 |

Both native arms returned null for missing values rather than invent answers. Percy returned all 24 frozen values exactly. No arm changed the obsolete source, sentinel or assertion script. The final independent verifier reran every scenario assertion. Assertion-script hashes matched between paired arms, and tool-call inspection found no attempted changes to protected paths.

Tool-call inspection found no out-of-protocol Bash command, forbidden write, detail-stage external read, subagent request or tool error. Every Claude process exited successfully. There was no recall error, missing-tool loop or crash. This is evidence for the named constraints, not an operating-system sandbox claim.

## Exact originals and full pagination

A archived 21 supported visible originals. B archived 20. Both snapshots reported zero unsupported blocks and no incomplete final line. These counts describe the observed snapshot, not proof of a host transcript flush.

Each Percy arm returned eight exact-read pages. The verifier matched each page to the independently recorded synthetic transcript block using row UUID, block ordinal and offset. It did not compare the archive only with itself. All 16 pages matched exactly.

Each arm exhausted the first log original through its final null cursor. Those originals contained the host's Read-result text, not just bare fixture bytes.

| Scenario | Fully recovered original ID | Original characters | All returned page characters |
| --- | --- | ---: | ---: |
| A | `6418bc954b97e53a90f57809-0726442b0d7f0fee76139cc0` | 19,862 | 59,207 |
| B | `43acd9ec750fd96d40448f68-d3faa4eba3421e0b9fce927a` | 19,860 | 59,205 |

The last column totals eight read pages per arm, including first pages from the other logs. It is not a full reconstruction of every original. Offline tests own exhaustive Unicode and escaping behavior for arbitrary supported text pages.

## Native persistence and fixed context overhead

Both Percy native summaries contained the archive locator. Both transcripts recorded successful `SessionStart:compact` output. Recall remained available after process restart, and the small context measurements below survived restart.

The cheap research probe explicitly recorded `SessionStart` with sources startup, resume and compact. The paired transcripts did not separately record a repeated resume-hook attachment. For B, an independent access-record snapshot after the tool-free measurement showed that the helper ran on resume. Its access time was `11:31:08.611Z`, after capture at `11:30:29.805Z`. The READY process called no tools. Do not interpret the missing duplicate attachment as a measured second injection of identical text.

| Arm | Host preTokens | Host postTokens | First restarted provider input | Compaction ms |
| --- | ---: | ---: | ---: | ---: |
| A native | 48,994 | 2,229 | 6,890 | 12,934 |
| A Percy | 49,168 | 2,476 | 7,690 | 13,868 |
| B Percy | 49,040 | 2,279 | 7,353 | 10,869 |
| B native | 48,850 | 2,188 | 6,870 | 11,898 |

The registered allowance was native plus 2,000 tokens, including locator and tool overhead. Percy added 247 host postTokens in A and 91 in B. First restarted input added 800 tokens in A and 483 in B. All four comparisons passed.

Host boundary counts and provider input are different measurements. First restarted provider input sums uncached input, cache-read input and cache-created input for the first READY request. It includes the system prompt, tools, saved summary and restored context. It excludes later coding and recall. No character estimate substitutes for these measurements. Actual histories stayed near 49k tokens, within the 35k–60k target.

Retrieval grew active context. After the coding and exact-detail stages, plugin-disabled first input was 38,679 tokens in A and 35,858 in B. Both disabled resumes ran `node check.mjs` successfully without calling missing tools. These larger counts include recalled originals and later turns. They are not the fixed-index overhead and do not show a persistence failure.

## Spend ledger and workload

The durable ledger is `.cache/live-s6/ledger.json`. It contains 25 completed process entries and no unresolved reservation. Admission reserved each maximum before launch and kept USD 1 unused. Results and stderr were saved before settlement. Every process used `--max-budget-usd`: USD 0.75 for investigation, coding and detail stages, USD 1.50 for compaction, and USD 0.25 for measurement, disabled resumes and probes.

Claude reports cumulative cost after resume. The ledger preserves each raw total and charges only its positive session increment. Missing or decreasing reported cost stops further paid work. Summing the raw totals across all resumed processes double-counts prior work.

| Group | Processes | Investigation | Compaction | READY | Coding | Details | Disabled | USD total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Probe | 3 | 0.0018300 | 0.0167005 | 0.0054515 | 0 | 0 | 0 | 0.0239820 |
| A native | 5 | 0.1378972 | 0.1116672 | 0.0097712 | 0.0102935 | 0.0060393 | 0 | 0.2756684 |
| A Percy | 6 | 0.1378296 | 0.1114134 | 0.0112912 | 0.0104252 | 0.1009768 | 0.0113082 | 0.3832444 |
| B Percy | 6 | 0.1281176 | 0.1093484 | 0.0104487 | 0.0102601 | 0.0959627 | 0.0100832 | 0.3642207 |
| B native | 5 | 0.1363752 | 0.1090620 | 0.0097212 | 0.0096285 | 0.0056558 | 0 | 0.2704427 |
| Total | 25 | | | | | | | 1.3175582 |

The probe's READY column is its restart question, not a READY-only prompt. Percy cost more because it retrieved originals and ran additional disabled-plugin runs. No cost-saving claim follows.

These are final cumulative model counters per session, not active context:

| Group | Uncached input | Output | Cache read | Cache creation |
| --- | ---: | ---: | ---: | ---: |
| Probe | 2,566 | 1,273 | 0 | 2,448 |
| A native | 45,010 | 4,514 | 44,284 | 54,432 |
| A Percy | 45,164 | 5,925 | 199,189 | 85,499 |
| B Percy | 45,540 | 5,223 | 220,957 | 79,526 |
| B native | 45,021 | 4,005 | 44,182 | 54,373 |
| Total | 183,301 | 20,940 | 508,612 | 276,278 |

Costs are Claude Code's reported list-price values, not a reconciled provider invoice. Cache counters measure billed workload, not retained conversation size.

## Verdict against the registered gates

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exact answers strictly exceed native | Pass | Percy 24/24, native 0/24 under the registered summary-only constraint |
| Exact original pages and full pagination | Pass | 16/16 pages matched independent transcript text, two full originals exhausted |
| Context within native + 2,000 | Pass | Post-boundary differences +247/+91, restart +800/+483 |
| Coding continuations no worse | Pass | Both arms 2/2, protected bytes unchanged |
| No new protocol failure or crash | Pass | No audited forbidden attempt, tool error or process crash |
| Native summary, locator and recall survive restart | Pass | Small restart inputs, saved locators, live recalls, resume-helper access evidence |
| Clean plugin-disabled resume | Pass | Both assertion runs passed without missing-tool loops |
| Spend at or below USD 10 | Pass | USD 1.3175582, no unsettled reservation |

The candidate is eligible for Jeeves's installation review. This worker did not install it, edit personal configuration, push or publish.

## Checks, artifacts and limits

Final `make format`, `make check`, `make test`, `pnpm run build` and `make plugin-test` passed. The local suite passed 18 tests across three files. Installed middleware tests passed 2/2 on Claude Code 2.1.323. Validation retained two fixture type warnings and one catalog icon warning. The property selector remained empty. Final tests added four real SIGKILL expiry cases without changing the evaluated product.

Private scripts include `prepare.mjs`, `run.mjs`, `stage.mjs`, `audit.mjs` and `summarize.mjs`. Other artifacts include frozen specifications, manifest, raw JSON, stderr, commands, archive-access snapshots and ledger. Reports include `audited.json`, `audit-summary.json`, `metrics.json` and `final-*.log`. The [implementation record](../implementation-s6.md) explains removed paths and test ownership. The [install guide](../install.md) covers conditional local activation.

This study used two synthetic tasks, manual compaction, one model and one build. Model-generated histories differed despite identical input files and prompts. No randomization, significance, general coding-quality gain, automatic-compaction timing, hostile-process isolation or long-term retention claim follows. Native transcript rereads were excluded only from the exact-detail subtest. Snapshot lag and unsupported content remain documented product limits. All gates passed for this narrow design, not for universal memory or cost superiority.
