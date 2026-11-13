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

`make format`, `make check`, `make test`, `pnpm run build`, and `make plugin-test` passed. The local suite passed 14 tests across three files. The property selector is empty. Installed recall transport passed two tests on Claude Code 2.1.323. Validation passed with seven fixture type warnings and one catalog icon warning. The build clears stale `dist` and `plugin/helper` before staging, so removed helpers cannot remain accidentally loadable.

Logs: `.cache/live-s6/{format,check,test,build,plugin}.log`. Probe spend: USD 0.023982, three completed processes, no unresolved reservation. No installation, ~/.claude settings edit, dependency addition, push or publication occurred.

## Remaining work

Update design source and diagrams, run paired S6 live evaluation with the frozen gates, write `docs/research/live-evaluation-s6.md`, and update `docs/install.md`. Run final gates and commit evidence. Keep the worker open for coordinator review and leave a fresh empty jj change.
