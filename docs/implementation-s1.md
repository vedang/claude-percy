# S1: manual range collapse

S1 implements an offline-testable manual round trip. It does not establish live handle resolution, provider acceptance, persistence across restart, or improved model quality. No installation is authorized by this implementation.

## Decisions

The helper uses schema 1 JSON over stdin. It derives its private archive scope from the host session ID and absolute project directory. The default root is `$XDG_STATE_HOME/claude-percy`, or `~/.local/state/claude-percy`. Tests set the standard XDG state location to a temporary directory under this repository's ignored `.cache/tests`. This is test isolation, not a plugin setting.

Source files have content hashes and scoped IDs. Each helper write flushes a private temporary file, renames it on the same filesystem, then flushes the directory. A preparation receipt is written before a replacement is returned. A receipt says **prepared**, never **applied**: only a later host observation can prove installation. That reconciliation, writer locks, lifecycle scope changes, retention and purge belong to S2. Do not install S1 as a production safety boundary.

Only observed, supported text and text-only tool cycles are eligible. The observer never rewrites an incoming row. Unobserved rows and ambiguous duplicate mappings are ineligible. User text and previous Percy notes are protected. The recent tail uses a labeled character estimate: about 20,000 tokens, or one quarter of a smaller observed window. This is not a provider token measurement. One plan selects one whole range, not arbitrary tool-output trims. It selects at most 16 source rows. A multi-row range covers at most half the eligible older text, except for one complete tool cycle. The full replacement note, including its recall IDs, must shorten the source estimate.

The helper uses streaming UTF-8 decoding so byte chunks cannot split and corrupt a character. Recall pages budget JSON-escaped bytes, not only raw characters. Index and search previews use smaller fixed pages to stay below the helper output limit. Unsupported rows keep only a fingerprint of their visible shape. A matching text-only row then becomes ambiguous and ineligible. Hidden reasoning never enters a source record or recall output.

### Digest and planning-tool suffix

Approved by Jeeves during S1: a full digest frozen at index time becomes stale as the index and plan tools append their own results. Instead, bind the index to its complete ordered prefix. At plan submission, verify that prefix and seal the current projection digest. At application, verify the sealed prefix again. Only an append-only suffix of Percy's own index/plan tool cycles and observed assistant text is allowed. New human input, unrelated tool work, changed prefix text, unsupported suffix rows and ambiguous mappings reject the plan. Engine handles never enter a source record, digest, or stored plan.

Each application attempt consumes the pending plan. A rejected plan cannot run again. No valid plan delegates to native compaction. A prepared receipt is not retried automatically. There is no automatic nudge, timer, paid call, or transcript-file modification.

### Installed host routing and plugin identity

Claude Code 2.1.322 rejects `$.session.compact` inside `command.run` with this diagnostic:

```text
called from a command.run hook, it would compact under the turn this hook is holding; call it from a later event (turn.complete)
```

Jeeves approved a deferred request. `/percy-apply` arms one request and says plainly that it applies at the end of the next turn. A distinct `turn.complete` handler requests compaction and clears the request before dispatch. It starts no model turn. New user input still invalidates the plan. A stale plan delegates to native compaction and is not retried. Natural command-to-turn event delivery remains a live gate. The offline runner requires the test to fire `turn.complete` explicitly.

The installed runner also does not construct a compaction transcript for a plugin-initiated request. Installed tests verify that the command arms once, a later event requests compaction, and explicit compaction-event messages accept a replacement. The real adapter/helper test supplies the host boundary and exercises durable preparation and exact recall together. Neither test claims live engine installation.

The installed validator reserves plugin names beginning with `claude-`. Jeeves approved plugin ID `percy`. The product and repository remain claude-percy. Tools use `mcp__percy__percy_index`, `mcp__percy__percy_plan` and `mcp__percy__percy_recall`. There are no old-name aliases.

## Test ownership

`tests/manual.test.ts` owns durable helper behavior through real Node processes and real repo-local files: exact original recovery, archive-before-replacement, single consumption, tool-cycle structure, protected rows, recent rows, and stale projection rejection. These are public command-boundary tests, not mocked acknowledgements. Installed plugin tests own middleware routing, between-turn command dispatch, and native delegation. Neither boundary proves a real Claude transcript was installed.
