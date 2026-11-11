# S1: manual range collapse

S1 implements an offline-testable manual round trip. It does not establish live handle resolution, provider acceptance, persistence across restart, or improved model quality. No installation is authorized by this implementation.

## Decisions

The helper uses schema 1 JSON over stdin. It derives its private archive scope from the host session ID and absolute project directory. The default root is `$XDG_STATE_HOME/claude-percy`, or `~/.local/state/claude-percy`. Tests set the standard XDG state location to a temporary directory under this repository's ignored `.cache/tests`. This is test isolation, not a plugin setting.

Source files have content hashes and scoped IDs. Each helper write flushes a private temporary file, renames it on the same filesystem, then flushes the directory. A preparation receipt is written before a replacement is returned. A receipt says **prepared**, never **applied**: only a later host observation can prove installation. That reconciliation, writer locks, lifecycle scope changes, retention and purge belong to S2. Do not install S1 as a production safety boundary.

Only observed, supported text and text-only tool cycles are eligible. The observer never rewrites an incoming row. Unobserved rows and ambiguous duplicate mappings are ineligible. User text and previous Percy notes are protected. The recent tail uses a labeled character estimate: about 20,000 tokens, or one quarter of a smaller observed window. This is not a provider token measurement. One plan selects one whole range, not arbitrary tool-output trims.

### Digest and planning-tool suffix

Approved by Jeeves during S1: a full digest frozen at index time becomes stale as the index and plan tools append their own results. Instead, bind the index to its complete ordered prefix. At plan submission, verify that prefix and seal the current projection digest. At application, verify the sealed prefix again. Only an append-only suffix of Percy's own index/plan tool cycles and observed assistant text is allowed. New human input, unrelated tool work, changed prefix text, unsupported suffix rows and ambiguous mappings reject the plan. Engine handles never enter a source record, digest, or stored plan.

Each application attempt consumes the pending plan. A rejected plan cannot run again. No valid plan delegates to native compaction. A prepared receipt is not retried automatically. There is no automatic nudge, timer, paid call, or transcript-file modification.

## Test ownership

`tests/manual.test.ts` owns durable helper behavior through real Node processes and real repo-local files: exact original recovery, archive-before-replacement, single consumption, tool-cycle structure, protected rows, recent rows, and stale projection rejection. These are public command-boundary tests, not mocked acknowledgements. Installed plugin tests own middleware routing, between-turn command dispatch, and native delegation. Neither boundary proves a real Claude transcript was installed.
