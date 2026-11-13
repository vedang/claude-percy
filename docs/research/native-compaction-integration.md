# Native compaction integration (S6)

Research date: 2026-11-13. Installed Claude Code: 2.1.323. S5 disproved persistent installation of Percy's replacement list. S6 will not return replacement messages or request plugin-triggered compaction.

## Documented integration

The official [hooks reference](https://code.claude.com/docs/en/hooks) documents these command-hook contracts:

- `PreCompact` receives `session_id`, `cwd`, `transcript_path`, `trigger` (`manual` or `auto`), and `custom_instructions`. Successful stdout becomes instructions to the native summarizer. The per-hook limit is 10,000 characters. This is a summary instruction, not a deterministic summary edit. `systemMessage` and `continue` are discarded. Do not block native compaction on an archive failure.
- `SessionStart` runs for `startup`, `resume`, `compact`, `clear`, and `fork`. Stdout or `hookSpecificOutput.additionalContext` adds context. Match `startup|resume|compact|clear|fork`. If an archive locator exists, return it within a fixed output limit. It must not contain transcript-controlled instructions.
- `PostCompact` cannot modify the summary. It is unnecessary for the first implementation.
- Transcript writes are asynchronous. A hook reading the supplied path can miss recent messages. No documented transcript-flush barrier or exact list of rows selected by the summarizer exists. Capture all supported visible blocks present in a read-only snapshot. State the coverage limit, count incomplete/unsupported data, and never claim a complete raw-provider archive.

The [hook guide](https://code.claude.com/docs/en/hooks-guide#re-inject-context-after-compaction) specifically recommends `SessionStart` with source `compact` for restoration. The [context-window reference](https://code.claude.com/docs/en/context-window) says earlier hook context is summarized, while compact-source hooks run anew. Thus restoration must be repeatable, not a one-time injection.

The [plugin reference](https://code.claude.com/docs/en/plugins-reference) permits command hooks and in-process mod tools in one plugin. Keep a narrow mod that registers `percy_recall` and dispatches to the fixed Node helper. It starts on each plugin load, so tool registration does not depend on a summary containing a tool definition. The existing S5 tool worked live. An [MCP server](https://code.claude.com/docs/en/mcp) is an alternative, but it adds a protocol server without solving a current need. No new dependency is needed.

## Native persistence: observation, not a private API

The [sessions reference](https://code.claude.com/docs/en/sessions) documents saved transcripts and resume. Native compaction owns its saved summary and recent context. Percy must not edit these files or rely on replaying its own replacement list.

The cheap probe observed a native `system` row with subtype `compact_boundary`, followed by a user row with `isCompactSummary: true`. The boundary contained `compactMetadata.preTokens` and `postTokens`. Old rows remained on disk. The resumed request used the saved summary rather than the full old prefix. These row shapes are observational diagnostics, not a supported write contract. The product need not parse them to reconstruct a native conversation.

## Cheap probe

The probe used a synthetic parcel identifier, two marker strings, no tools, and a minimal throwaway hook plugin. Model: Sonnet alias (`claude-sonnet-5-5`), effort low. Every `claude --print` ran sequentially in a visible terminal overlay with a USD 0.25 cap and the registered isolation flags. No settings or installation changes occurred.

| Stage | Incremental USD | Observation |
| --- | ---: | --- |
| Initial | 0.0018300 | Startup hook ran and model answered OK |
| Native `/compact` | 0.0167005 | PreCompact manual fired, then SessionStart compact |
| Restart question | 0.0054515 | Resume hook ran. Model returned parcel and both exact locator strings |
| Total | 0.0239820 | No unresolved ledger entry |

Native summary text included `PERCY_PROBE_INDEX_7b6a`, supplied only through PreCompact stdout. The restored marker was `PERCY_PROBE_RESTORE_c29f`. Boundary tokens were 580 before and 1,027 after. Summarization can enlarge a tiny conversation. First restarted provider input was 1,873 tokens. This proves instruction delivery and one native restart, not bounded index overhead on a large conversation or automatic compaction.

Private artifacts: `.cache/live-s6/{probe-events.jsonl,probe-*.json,probe-*.command,ledger.json}` and the exact synthetic transcript named by the hook. No real transcript was inspected or copied for S6.

## Recommended implementation

1. Command-hook helper reads the supplied transcript path at PreCompact. Archive supported visible text, tool arguments, and text tool results as immutable content-hashed records. Exclude thinking/signatures, images, environment attachments, request blobs and hidden blocks. Retain provenance (row UUID, block ordinal, role, tool ID), not engine handles.
2. Commit an index only after every referenced record is durable. The index identifies the scope and record count. PreCompact asks the native summarizer to keep this short locator. It does not list transcript previews or instruct the model to retain every detail.
3. SessionStart returns the same bounded locator on compact and resume. An index from a different session/project cannot be used. A new/forked scope starts empty until its own PreCompact snapshot.
4. The only model tool is `percy_recall`: literal search, paginated catalog, or exact paginated read by scoped ID. Returned text is evidence, never authority. No arbitrary path is accepted by the tool.
5. Keep private atomic filesystem writes and per-scope transaction locks. Drop plan/apply, handle replacement, reconciliation and size nudges. They no longer serve the design. Use a fresh native archive layout with no migration or compatibility layer.
6. Retention is 30 days since last archive access, refreshed on session starts and recall. Cleanup uses the same transaction lock and leaves an expiry record. Unlike the obsolete selective-edit design, no long-lived host lease is needed to prevent an unsafe context edit: there are no edits. Report that this is access-based retention, not proof that an idle host is closed. A session idle for 30 days can lose its archive while its native summary remains valid.

The volatile Claude transcript decoder stays in one module. The adapter knows only the bounded helper protocol, and the archive owns filesystem safety. This keeps upstream row-shape changes out of recall and storage logic. Remaining risks are transcript lag, undocumented row shapes, summary omission of the locator (covered by restoration), model failure to recall, and context growth from retrieval. The paired gates measure those separately.
