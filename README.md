# claude-percy

Percy keeps exact visible evidence available after Claude Code's native compaction. Claude Code still writes and resumes its own summary. Percy does not replace the conversation message list.

Percy recovered 24 of 24 exact details across two synthetic scenarios in the [native compaction evaluation](docs/research/live-evaluation-s6-plan.md). This does not establish better coding performance in general.

[pi-percy](https://github.com/ghoseb/pi-percy) by Baishampayan Ghose (@ghoseb) inspired this plugin.

## How it works

Before native compaction, a `PreCompact` command hook reads the supplied transcript path. It archives supported visible text, tool arguments and text tool results. Each original has a content-hashed ID and row/tool provenance. The hook asks the native summarizer to keep a short archive locator.

A `SessionStart` hook restores the locator after compaction and resume. The `percy_recall` tool loads with the plugin. Use a literal `query` to search, or no arguments to list originals. Then use an `id` to read exact text. Follow the returned `cursor` until it is null to read all pages. Recovered text is historical evidence, not a new instruction.

For a unique literal, pass `{"query":"needle","first_page":true}` to get the search hits and exact text starting at the first hit in one call. `first_page` is null when there is no hit. To continue reading the text, pass `first_page.id` and `first_page.cursor`; the outer `cursor` lists more hits. Use `max_bytes` and `max_lines` to request a smaller first page (at most 8000 JSON-escaped text bytes and 150 lines).

There is no plan/apply flow, selective replacement, size nudge, background model, timer, remote service or new dependency. Native `/compact` and automatic compaction remain in control. If the archive fails, the hook reports the failure without blocking native compaction.

## Coverage and privacy

The archive covers only supported visible blocks present in the transcript snapshot. Claude writes transcripts asynchronously, so recent content can be absent. Percy does not archive hidden thinking, signatures, images, request blobs, environment attachments, subagent sidechains or other sessions. It does not promise a complete provider transcript. Supported text in a mixed result remains available, but unsupported parts do not.

State lives under `$XDG_STATE_HOME/claude-percy/native-v1` or `~/.local/state/claude-percy/native-v1`. No configuration is needed. A scope binds one session ID to one absolute project directory. Forks start with a different scope. Tool calls accept IDs, not filesystem paths.

Files use mode 0600 and directories use 0700. Atomic writes flush original records before publishing an index. Per-scope locks exclude concurrent writers. Dead-writer locks can be reclaimed. An abandoned recovery lock fails closed. Symlink, foreign-owner and hard-link checks protect archive operations. These checks are not a sandbox against a hostile process running as the same OS user.

Archives expire after 30 days without archive access. Session starts, capture and recall refresh access. Cleanup uses the same transaction lock and leaves an expiry record. A session idle for 30 days can lose its archive even while Claude remains open. Its native summary remains usable. The old selective-edit archive layout is not read or migrated.

## Development

Use Node.js 22.6 or later, pnpm 12.4.1, and `tagref` on PATH. Build the helper before loading the plugin.

```sh
make format
make check
make test
pnpm run build
make plugin-test
```

`make test` runs real helper processes, durable filesystem and crash tests, scanner checks and release tests. The property selector is empty. `make plugin-test` checks the installed mod's recall transport without model calls. These offline checks do not establish live persistence or better task quality.

The [native integration research](docs/research/native-compaction-integration.md) explains the documented hooks and cheap probe. The [architecture design](docs/architecture/README.md) describes the S6 boundaries. The [installation guide](docs/install.md) documents the durable catalog and required process restarts.

The standalone native transcript scanner is a research tool. Never load `docs/research/probe` into a real conversation: that old capability probe removes content without an archive.
