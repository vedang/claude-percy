# S5 live evaluation and repair

S5 began at empty `ynlqvomr f63ce1d3` on `eed5a36b`. The evaluation plan was committed before paid work as `56d1c858`. Jeeves accepted it. The worker did not upgrade installed tools. The observed Claude Code build was `2.1.323`, versus `2.1.322` in earlier records.

## First live failure

The first native investigation, native `/compact`, and restarted continuation completed. The Percy investigation loaded the plugin and exposed live index tools. Three index calls and two plan calls followed. Both plans returned `stale_projection`, despite fresh digests. No selective replacement occurred. `/percy-apply` then reported no pending plan. Native fallback compaction and its restarted coding continuation completed.

All task data was synthetic. Raw results, prompts, ledger, and transcripts extracted for inspection stay under ignored `.cache/live-evaluation/`. The synthetic host session is `32dcc665-aa1d-4902-888a-8db15d5ae37f`. Its saved index has thinking-only assistant projections at ordinals 27, 30, and 33. These contain empty text, no calls, and no results. The ordinary index/plan calls beside them carry archive IDs from the observer.

`verifySuffix` required archive IDs for every appended row. Hidden reasoning correctly has no archived original. Thus an empty assistant projection between index and plan caused rejection. The failure was not a changed prefix or a stale model-supplied digest.

## Authorized repair

Jeeves authorized a focused regression and repair before reruns. Only empty assistant projections now bypass the suffix archive-coverage requirement. The adapter still retains these rows through fresh live handles. Percy neither archives hidden bytes nor makes opaque rows eligible for editing.

The full indexed prefix must still match exactly. New user input, unrelated tool calls, unobserved visible text, and unsupported visible tool rows still reject the plan. This is not a general permission to ignore unknown suffixes.

The existing owner-boundary test in `tests/manual.test.ts` now replays minimized normalized rows 27–28 from the synthetic history. Its fixture is `tests/fixtures/live-planning-suffix.json`. It captures a synthetic hidden marker as unsupported, then exercises real helper plan, apply, and exact recall. A search must not recover the hidden marker. Existing changed-prefix, human-input, and unrelated-tool regressions remain. Two added cases cover unobserved assistant text and an empty user row.

The focused regression failed before the repair at plan acceptance. It then passed. Logs are `.cache/live-evaluation/regression-red.log` and `regression-green.log`. No production test flag, helper export, or injected acknowledgement was added.

`make format`, `make check`, and `make test` passed after the repair. The local suite passed 86 tests across six files. The property selector remains empty. `pnpm run build` passed. `make plugin-test` passed three installed tests on 2.1.323. Validation passed with 19 existing test-fixture type warnings and one icon warning. Existing lint warnings are not new failures.

## Budget accounting and policy

Claude reports cumulative session cost after `--resume`. The ledger preserves each raw `total_cost_usd` and charges only its positive increment over the previous result for that session. Regressing totals or missing costs stop paid work. Each process reserves its maximum budget before launch and saves its result before settlement. Initial reservations cannot use the USD 4 safety reserve.

Policy refused an explicit nested shell invocation of the cache runner before execution: `host-explicit-shell: explicit nested shells can hide generated or piped commands`. The worker stopped and asked Jeeves. Jeeves approved the normal shebang executable path. That visible invocation passed policy. No protection or credential changed.

## Remaining work at repair checkpoint

Report the repair commit before rerunning. Use fresh disposable history for the repaired A Percy arm, retain the failed run in the cost and defect report, and run the B pair. Keep the registered acceptance gates unchanged. No installation is authorized for this worker. Jeeves owns installation after an accepted verdict.
