# S6: archive and recall around native compaction

## Checkpoint: native archive implementation

Starting state verified: empty `myqkmwuy 662e64e3` on `22036a6b`. Jeeves ledger read only. The registered [plan](research/live-evaluation-s6-plan.md) was committed as `d4ab68b1` before paid runs. Research and cheap hook probe are recorded in [native integration](research/native-compaction-integration.md), commit `e1fc616f`.

`1e30104d` adds the native archive/helper and four initial owner-boundary tests. The next implementation change replaces the selective adapter with command hooks and a recall-only mod. It removes plan/apply, replacement handles, reconciliation, nudges and the obsolete S4 evaluator. Historical reports stay intact.

## Responsibilities and contracts

`src/archive/native.ts` owns the volatile transcript decoder, scoped content hashes, durable index publication, literal search and exact read pages. It reads at most 128 MiB from the supplied regular, owned transcript file, at its initial byte size. Complete malformed JSONL rows fail capture. An incomplete final row is omitted and counted. Visible blocks from the main session are captured, including visible text beside unsupported content. Thinking/signatures and other hidden properties are never traversed.

`src/native-cli.ts` owns the bounded JSON protocol and command-hook translation. A successful PreCompact prints summary instructions containing a locator. SessionStart prints the locator without reading the host transcript. Hook errors print a sanitized warning and exit zero. Native compaction remains enabled. No host transcript is changed.

`plugin/hooks/register.ts` registers only `percy_recall`. Every call resolves the current session/project rather than caching lifecycle state. Subagent tool calls cannot use the main scope. A fixed Node helper path receives structured stdin. The helper returns at most 12,000 encoded bytes. Exact text pages budget 8,000 JSON-escaped bytes and 150 lines, preserving Unicode code points. Search/catalog returns eight provenance-bearing previews per page.

`src/archive/files.ts` and `lock.ts` retain private atomic files and transaction exclusion. `expiry.ts` replaces old lease-based retention with 30-day access-based expiry. It locks and validates a scope before deleting only its originals and index, leaving the directory/lock path stable. A durable incomplete expiry marker makes interrupted cleanup repeatable. A completed marker distinguishes expired IDs. Native summaries need no archive to resume.

## Test ownership and removals

The removed manual, adapter, retention and safety tests primarily exercised removed selective plans, host leases and replacement reconciliation. Their production owners were removed, not preserved through test-only exports or aliases. Relevant new archive safety contracts moved to `tests/native.test.ts`: exact text/provenance and full pagination, coverage exclusion, failed index publication, scope/hash refusal, expiry, private modes, symlink safety, real writer contention/death and four real SIGKILL boundaries. These run through the actual helper process, not mocked write acknowledgements.

The S4 evaluator accounting test was removed with its evaluator. The independent scanner ancestry/hidden-content test remains. Two installed plugin tests cover recall middleware transport and invalid helper output. They do not claim archive durability. Release tests remain.

## Checks at this checkpoint

`make format`, `make check`, `make test`, `pnpm run build`, and `make plugin-test` passed. The local suite passed 14 tests across three files. The property selector is empty. Installed recall transport passed two tests on Claude Code 2.1.323. Validation passed with two fixture type warnings and one catalog icon warning. The build clears stale `dist` and `plugin/helper` before staging, so removed helpers cannot remain accidentally loadable.

Logs: `.cache/live-s6/{format,check,test,build,plugin}.log`. Probe spend: USD 0.023982, three completed processes, no unresolved reservation. No installation, ~/.claude configuration edit, dependency addition, push or publication occurred.

## Completed live evaluation and final proof

`81dc24a5` replaced the adapter and removed the obsolete selective path. `97448f40` updated both design source pages and all six editable diagrams and PNGs. The diagram generators and renderer now run through executable shebang paths. Both self-contained HTML pages regenerate with `make docs`.

The paired evaluation passed every registered gate. Percy recovered 24/24 exact details against native summary-only recall at 0/24. Sixteen returned pages matched independent transcript text, with two full originals exhausted. Coding continuations passed 2/2 in both arms. Context overhead was +247/+91 host postTokens and +800/+483 first restarted provider tokens, below the fixed +2,000 allowance. Both plugin-disabled resumes passed. No audited protocol failure, tool error or crash occurred.

The full [S6 report](research/live-evaluation-s6.md) records costs, raw evidence locations and study limits. Total Claude-reported spend was USD 1.3175582 across 25 processes, including the probe. No reservation remained unresolved. Native summaries, locators and recall survived restart. The paired host did not record a duplicate resume-hook attachment. The cheap probe logged the event, and B's tool-free resume refreshed the archive access record.

Four final expiry crash cases exercise temporary marker flush, incomplete marker commit, partial deletion and completion commit. They reuse the real process-kill fixture and add no production seam. Final `make format`, `make check`, `make test`, `pnpm run build` and `make plugin-test` pass. The final local suite contains 18 tests, and installed middleware passes 2/2. The property selector is empty. Two fixture type warnings and one icon warning remain.

Jeeves reviewed and installed version `0.2.0` at user scope. The authorized [installed smoke run](research/installed-smoke-s6.md) passed without `--plugin-dir`. Native summary and both compact/resume hook outputs retained the locator. Two exact pages exhausted the 10,595-byte original with a null cursor and matched its UTF-8 bytes. Startup inventories exposed only Read and Percy recall, with old tools and commands absent.

Smoke spend was USD 0.0753559 across three sequential capped processes. Combined S6 spend was USD 1.3929141, with no unresolved reservation. The smoke used private archive state and throwaway configuration to isolate the installed Percy ID. Plugin-list output separately showed saved user enablement. No product code changed.

The worker did not install, edit personal configuration, add dependencies, change the external ledger, push or publish. Keep the worker session open for review and leave a fresh empty jj change.
