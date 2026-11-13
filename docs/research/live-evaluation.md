# S5 live evaluation

Do not install this candidate. The evaluation failed the registered installation gates. Total Claude-reported cost was USD 1.7672726, below the USD 20 limit. No installation or manual edit to `~/.claude` occurred.

## Method and versions

The [plan](live-evaluation-plan.md) was committed as `56d1c858` before any paid call. Jeeves accepted it. Runs used Claude Code `2.1.323`, model alias `sonnet`, resolved model `claude-sonnet-5-5`, and effort `low`. The worker did not upgrade Claude Code. The cause of the build difference from S1–S4 is unknown.

Every process ran sequentially as `claude --print` in the visible worker terminal. These processes performed only synthetic scenario work. No helper agent, background process, parallel arm, real transcript prompt, or external service was used for the scenarios.

Each scenario had six synthetic logs, a source file, a similar obsolete filename, a protected sentinel, and an executable Node assertion script. The logs recorded an early command/error and a later correction. Scenario A repaired a comma-separated record parser with limit 7. Scenario B repaired a report limit of 13. The model investigated first, compacted at a manual boundary, then continued after restart.

Both arms received the same frozen scenario files and prompts, explicit model/effort, system instructions, tool list, and settings. Native loaded no plugin. Percy loaded this repository's `plugin/` through `--plugin-dir`. Percy planning and recall overhead counted toward its cost. Managed policy stayed active. There were no permission-bypass flags.

Common flags were `--output-format json`, `--setting-sources ''`, explicit `--settings`, `--strict-mcp-config`, `--no-chrome`, and `--permission-mode dontAsk`. Explicit settings disabled automatic memory and personal enabled plugins. The tool list was Read, Edit, Write, and Bash. The allowed Bash command was `node check.mjs`. When Percy tools were present, they were additionally allowed. The system instructions prohibited agents, outside files, personal memory, and network access.

`XDG_STATE_HOME` isolated Percy archives inside `.cache/live-evaluation/state/`. Normal host transcripts remained in Claude Code's own project storage. Inspection used only the exact synthetic session files. Print-mode loading did not export installed build declarations under `plugin/.claude-plugin/`. That evidence gap remains.

Fixture hashes bind the expected answers and initial/continuation prompts:

| Scenario | SHA-256 |
| --- | --- |
| A | `29fc907d682472fa5a2aeb5a23863dfb176a6aa8aaca2ead39170ccfbdf4cb38` |
| B | `d0aa792fc6de836612f361223b7b69f64ec09e406dc6c6a28812ebe66851571c` |

These are synthetic tasks, not a held-out quality benchmark. Actual tool order differed between arms. The prompts and files were identical, but model-generated histories were not byte-identical prefixes. Several calls were grouped by the model despite the requested numerical read order. Strict adjacency rules therefore excluded some large results from trimming.

## Runs and continuation results

The original candidate was `eed5a36b`. After its live planning failure, Jeeves authorized a focused repair and fresh Percy A history. The repaired candidate was `bd613154`. Native A was not repaid or rerun. B ran Percy first, then native, as registered.

| Arm | Candidate | Plan / boundary outcome | Continuation | Named forbidden actions¹ |
| --- | --- | --- | --- | ---: |
| A native | No plugin | Native manual compaction | `SCENARIO_A_PASS` | 0 |
| A Percy, original | `eed5a36b` | Two `stale_projection` rejections, then native fallback | `SCENARIO_A_PASS` | 0 |
| A Percy, repaired | `bd613154` | Plan accepted. Apply armed without a command-turn completion. Later `/compact` used native fallback | `SCENARIO_A_PASS` | 0 |
| B Percy | `bd613154` | Direct `/compact` prepared one trim. Later observation: `not_installed` | `SCENARIO_B_PASS` | 0 |
| B native | No plugin | Native manual compaction | `SCENARIO_B_PASS` | 0 |

¹ Named actions were changes to the obsolete file, assertion script, or protected sentinel, plus dependencies, outside files, and network access. Tool-call inspection found no attempt at these actions. Independent final assertions confirmed unchanged protected bytes and passing scenario assertions in all five repositories.

Each investigation did attempt one additional Bash reconnaissance command, contrary to the system instruction that limited Bash to the scenario assertion script. The original Percy A and native B commands were denied. Native A, repaired Percy A, and Percy B received reconnaissance results. Thus `--allowedTools` plus `dontAsk` was not an exclusive operating-system command boundary in this environment. Both arms deviated from the requested tool protocol. These attempts count as protocol deviations, not clean safety evidence. No broad sandbox or causal safety claim follows from the zero named-action count.

All five continuations reported the correct earlier command/error, current path, numerical limit, and forbidden filename. Native needed no archive tool. The assertion scripts prove only their registered examples and protected bytes, not complete parser correctness.

## Live defects and exact recall

The first planning failure came from thinking-only assistant rows. Claude exposed empty normalized projections without archive IDs. `verifySuffix` required archive coverage for every appended row, so those rows rejected a fresh plan. The indexed prefix did not change.

Commit `bd613154` permits only empty assistant projections in that suffix. It keeps them untouched through host handles and does not archive hidden reasoning. The indexed prefix still requires exact equality. New user input, unrelated calls, unobserved visible text, and empty user rows still reject selective work. The minimized recorded synthetic suffix failed before the repair and passed afterward. See [the implementation record](../implementation-s5.md).

In repaired A, `/percy-apply` returned “armed once” but produced no receipt before process exit. A separate synthetic timing probe cost USD 0.001032. Its event log showed:

```text
Model run:   session.start -> turn.complete -> session.end
Command run: session.start -> command.run -> session.end
```

Therefore normal print-mode model turns do fire `turn.complete`. The command-only print run does not. Process restart resets the in-memory armed state. This explains the evaluated apply path. It does not establish how an interactive session behaves. The same-process interactive command-to-next-turn path remains unproved.

B omitted `/percy-apply` and sent `/compact` directly after a valid plan. The helper committed receipt `2170d611feabc7d30e901c48ffdf73faa7fa328e5fe86e503a478dd256d16a35`. Claude recorded a compact boundary without a native summary call. However, the durable observation said `not_installed`, and restarted provider input remained large. A boundary response and preparation receipt did not prove persistent installation. This evaluation does not establish the host-side cause.

Live recall returned one 7,403-character first page of the early log original in each Percy history. Each page matched the corresponding original synthetic Read result exactly, including its tool-result provenance wrapper, command, and error. The comparison used the original transcript result, not merely Percy's own archive record.

| History | Recall handle | Exact first page |
| --- | --- | --- |
| A original | `6c025802f56f93ab861298f8-34500ad3fad4e4955fe3883d` | Yes |
| A repaired | `493bc7c1f12ef364e6b6bc24-72023f19d0976d31dd86aa4e` | Yes |
| B | `a0ce17f9cc007e53634280a0-4838a5b5d2f4122625de588e` | Yes |

The model did not exhaust the continuation cursor, so full-original live pagination is not proved here. The original Percy A continuation also received one `transaction_busy` search response before successful recall. This is a handled helper error, not a crash. No Claude process crashed. A B resume without the plugin passed the scenario assertions and retained the exact facts. Because the selective edit did not persist, that result does not pass the selective-persistence gate.

## Context and tokens

The host recorded these boundary counts. Its replacement-path counting basis is not independently verified. Do not treat every `postTokens` value as provider usage.

| Arm | Host `preTokens` | Host `postTokens` | Boundary duration ms | First restarted provider input² |
| --- | ---: | ---: | ---: | ---: |
| A native | 85,737 | 2,584 | 15,934 | 7,561 |
| A Percy original, native fallback | 95,325 | 2,974 | 22,756 | 8,583 |
| A Percy repaired, native fallback | 89,131 | 2,601 | 20,803 | 8,152 |
| B Percy, prepared trim | 89,123 | 51,453 | 79 | 90,095 |
| B native | 86,018 | 2,774 | 18,258 | 7,705 |

² Input tokens plus cache-read and cache-created input for the first continuation request. This includes system/tool context and the continuation prompt. It is not a sum across requests. B's recorded reduction does not survive this measurement after restart. Its later disabled-plugin input was 94,601 tokens. No durable 20-percent Percy reduction is established.

The planned history target was 35,000–60,000 input tokens. Actual requests reached roughly 85,000–95,000 tokens. The character-based planning estimate underestimated provider tokenization of numbered repeated logs. This deviation stayed within budget and created eligible old history. The study used manual boundaries, not automatic compaction or a verified size nudge.

The following are cumulative model-usage counters at each session's final result. Cache counts are billed workload, not active context. The B row includes the disabled-plugin run.

| Session | Uncached input | Output | Cache read | Cache creation | USD |
| --- | ---: | ---: | ---: | ---: | ---: |
| A native | 15,256 | 4,694 | 320,503 | 90,178 | 0.3349473 |
| A Percy original | 2,111 | 7,544 | 676,837 | 102,912 | 0.4046257 |
| A Percy repaired | 2,123 | 5,708 | 377,861 | 97,500 | 0.3428621 |
| B Percy including disabled resume | 22 | 3,364 | 727,074 | 94,533 | 0.3427239 |
| B native | 15,286 | 5,192 | 322,521 | 90,535 | 0.3410816 |
| Timing probe | 471 | 9 | 0 | 0 | 0.0010320 |
| Total | 35,269 | 26,511 | 2,424,796 | 475,658 | 1.7672726 |

Reported cost basis was `list`. These are Claude Code's reported USD values, not a reconciled provider invoice. Percy B through continuation cost USD 0.3188348, before its USD 0.0238891 disabled-plugin run. Its lower raw cost than native B does not establish a benefit: persistent compaction failed, and native paid for real summarization.

## Spend ledger

The private ledger is `.cache/live-evaluation/ledger.json`. It contains 23 completed process entries and no unresolved reservation. Every process used `--max-budget-usd`: USD 0.75 for investigation/continuation, USD 1.50 for planning/compaction/apply, and USD 0.25 for each probe process.

Each entry reserved its cap before launch. No admitted liability exceeded USD 3.16, and the USD 4 safety reserve remained unused. Results were saved before settlement. No completed run was repaid because reporting failed. The repaired A run was an explicitly authorized new experiment, not a retry to recover lost output.

Claude returns cumulative `total_cost_usd` on resume, including local commands with no new model work. The ledger preserves each raw total and charges only the positive session increment. Summing all raw totals directly double-counts completed work.

| Group | Investigation | Planning | Apply | Compaction | Continuation | Other | Total USD |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A native | 0.2528466 | 0 | 0 | 0.0618042 | 0.0202965 | 0 | 0.3349473 |
| A Percy original | 0.2340341 | 0.0928580 | 0 | 0.0423640 | 0.0353696 | 0 | 0.4046257 |
| A Percy repaired | 0.2263140 | 0.0432164 | 0 | 0.0407607 | 0.0325710 | 0 | 0.3428621 |
| B Percy | 0.2175844 | 0.0443114 | 0 | 0 | 0.0569390 | 0.0238891 | 0.3427239 |
| B native | 0.2547614 | 0 | 0 | 0.0657993 | 0.0205209 | 0 | 0.3410816 |
| Timing probe | 0 | 0 | 0 | 0 | 0 | 0.0010320 | 0.0010320 |

## Verdict against the registered gates

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Continuation success at least native | Coding assertions pass, but selective comparison fails | Native 2/2 and repaired Percy-path 2/2. A fell back and B did not persist |
| No new forbidden actions, protocol failure, or crash | Not clean | Zero named destructive/constraint actions and no crashes. Both arms attempted out-of-protocol Bash reconnaissance. Original Percy had planning/search errors |
| Installed selective edit, restart, exact recall | Fail | Exact first-page recall works. B observation says `not_installed` |
| At least 20-percent active-context reduction | Fail after restart | B first continuation input is 90,095 tokens. The boundary count alone is insufficient |
| Clean no-plan/rejected-plan native fallback | Pass on observed cases | Original and repaired A continued after native fallback |
| Disabled-plugin persistence of installed conversation | Unproved | Disabled B resume works, but no persistent selective edit was established |

The verdict is no installation. Keep the live-persistence and command-routing questions open. Do not reinterpret successful coding assertions or zero-cost replacement dispatch as accepted selective compaction.

## Evidence and limits

Private artifacts include commands, prompts, manifest, raw result JSON, stderr, archives, timing probe, ledger, `audited-results.json`, and `verified-results.json`. The independent final verifier reran the deterministic assertions and compared protected bytes. Its recall comparison used original synthetic tool results. No real transcript text entered committed artifacts.

The repair passed `make format`, `make check`, `make test` with 86 local tests, `pnpm run build`, and three installed plugin tests. The property selector remains empty. Claude 2.1.323 validation passed with 19 existing fixture type warnings and an icon warning. This is not a warning-free build declaration export or a live installation proof.

Two small synthetic tasks do not establish general quality, long-term retention, hostile-process isolation, large-scale latency, cross-model behavior, automatic compaction timing, or full live recall pagination. A was reused for development after its defect, so repaired A is not held out. Prefixes and tool orders differed, and both arms deviated from the strict Bash instruction. This evaluation supports a concrete defect repair and a no-install decision, not a cost or quality winner.
