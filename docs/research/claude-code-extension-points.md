# Claude Code extension points for compaction

Observed on 2026-11-11. Installed CLI: `2.1.322 (Claude Code)`. Commands ran only for help, version, plugin analysis, and offline plugin tests. No Claude conversation or paid request ran. Online documentation can describe a different build. A passing offline test is not proof of live persistence.

## Evidence hierarchy

Use the installed build's behavior first, its exported types next, and the public types as a design reference. The [mods creation guide](https://code.claude.com/docs/en/plugins/mods/create.md#get-type-definitions-for-your-version) says that an interactive `--plugin-dir` load exports types under `.claude-plugin/types/`. No interactive load ran during this task. Therefore this study does not claim to possess installed-build declarations.

The fetched public declarations are [Anthropic's `claude-code.d.ts`](https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts), with SHA-256 `003efd2eefbfa2ae00735148dc394c95c05965c7daea6c1cfa7af483dac6b6ea`. That digest identifies the fetched bytes, not a release. The [web reference](https://code.claude.com/docs/en/plugins/mods/reference.md) summarizes `session.compact` as a veto. The public types also describe replacement messages. That difference materially changed the proposed design.

## Command hooks

All rows in this table refer to the [official hooks reference](https://code.claude.com/docs/en/hooks.md). A command receives JSON on stdin. Common fields include `session_id`, `cwd`, `transcript_path`, and `hook_event_name`. Transcript writes are asynchronous. A file read can miss the latest message.

| Event | Relevant input and output | Use and limit |
| --- | --- | --- |
| `PreCompact` | Match `manual` or `auto`. Input adds `trigger` and `custom_instructions`. Successful plain stdout becomes summary instructions, capped at 10,000 characters per hook. | Can guide the native summary, not return a selective history. Exit 2 or `decision: block` blocks compaction. Blocking an overflow-recovery compaction can fail the request. `systemMessage` and `continue` are discarded. |
| `PostCompact` | Input adds `trigger` and `compact_summary`. | Can record the native summary. Cannot change the result or stop it. |
| `SessionStart` | Sources include `startup`, `resume`, `clear`, `compact`, and `fork`. Supports stdout or `hookSpecificOutput.additionalContext`. | Can restore a bounded recovery note after compaction. Cannot rewrite earlier messages. The [guide gives a compact-source example](https://code.claude.com/docs/en/hooks-guide.md#re-inject-context-after-compaction). |
| `UserPromptSubmit` | Input includes the submitted `prompt`. Additional context goes alongside it. | Suitable for a bounded next-turn reminder. Cannot replace the user's prompt. Also fires for some engine-started turns, so it is not proof of human input. The default command timeout is 30 seconds. |
| `Stop` | Includes `stop_hook_active` and `last_assistant_message`. Can return feedback that continues the conversation. | Can inspect final text without trusting a lagging transcript. Repeated blocking/feedback can loop or create paid turns. Not a timer and not an edit primitive. |
| `SessionEnd` | Session identity and reason. | Can archive a transcript, subject to the event's short time budget. It is too late to protect evidence already lost from a projection. |

General hook context output is capped. Overlarge output usually becomes a saved-file path and a preview. `PreCompact` instructions instead get cut at the cap. A companion must enforce a smaller budget itself. Hook-added context is summarized with other history unless a new hook restores it. Sources: [hook output limits](https://code.claude.com/docs/en/hooks.md#json-output), [what survives compaction](https://code.claude.com/docs/en/context-window.md#what-survives-compaction).

## Plugins and skills

A [plugin](https://code.claude.com/docs/en/plugins/overview.md) packages skills, command hooks, MCP servers, and optional in-process hooks. Its manifest is `.claude-plugin/plugin.json`. The installed `claude --help` offers `--plugin-dir`, which loads a local directory for one session. This avoids editing permanent settings during a later approved smoke test. Plugin loading is not sandboxing. The plugin runs with the user's authority. See [plugin security](https://code.claude.com/docs/en/plugins/security.md).

[Skills](https://code.claude.com/docs/en/skills.md) add instructions, not a history-editing API. A recall skill can tell Claude to search an archive and request exact originals. The model can ignore the instruction. Frontmatter controls invocation, and descriptions remain in context. Current compaction behavior re-injects invoked skill bodies with per-skill and total caps. A skill alone cannot promise that old evidence remains retrievable. Sources: [skills](https://code.claude.com/docs/en/skills.md), [context survival table](https://code.claude.com/docs/en/context-window.md#what-survives-compaction).

## Mods: the closer mapping

A [mod](https://code.claude.com/docs/en/plugins/mods/overview.md) is a plugin with a JavaScript/TypeScript hooks module. `hooks/hooks.json` names the module. It exports `register(on, options)`. Events form a middleware chain through `next(e)`. Events are frozen. The module has no Node, direct file access, or timer globals. It calls the host through `$`. Imports must stay inside the plugin, apart from the allowed `claude-code` helpers/types. Sources: [reference](https://code.claude.com/docs/en/plugins/mods/reference.md), [events](https://code.claude.com/docs/en/plugins/mods/events.md), [API](https://code.claude.com/docs/en/plugins/mods/api.md).

| API or event | Documented capability | Design consequence |
| --- | --- | --- |
| `session.compact` | Public types define `messages`, `instructions`, `trigger`, and optional `agentId`. A handler can return `{ messages, tokensBefore?, tokensAfter? }` or `{ skip }`. | Closest supported selective-compaction boundary. Existing handles preserve whole engine messages. This result shape passed the installed offline runner. |
| `$.session.compact({instructions})` | Requests plugin-triggered compaction between turns. It rejects while a turn runs and skips the calling handler in event routing. | Never call it from the plan-submission tool. A distinct, deferred boundary path must consume the pending plan. Its routing needs a live test. |
| `turn.step` | Can change model or effort. The message count and transcript are pinned. | Not a general per-request history-rewrite API. Do not claim Pi's `context` hook parity. |
| `session.append` | Sees each newly stored row and can rewrite its text/content. | Observe and archive, but return the row unchanged. Rewriting here loses evidence at ingestion and differs from selective old-context cleanup. |
| `$.session.messages()` | Returns normalized role/text/tool summaries, newest 4,096 entries. Handles occur on compaction-event messages, not this ordinary call. | Useful for an index, not a complete raw archive. Late loading cannot recover an unbounded past from this call. |
| `$.tool.register`, `tool.call` | Registers a JSON-schema tool, exposed with an MCP-style plugin name. | Provides index, plan submission, and recall without running an MCP server. Keep descriptions stable. |
| `$.session.usage()` and `session.measure` | Exposes context tokens/window/percent and usage. A full breakdown can call the token-count API. | Use the free ordinary usage call only. Token estimates can be unavailable. Do not silently request a paid/full count. |
| `$.clock`, `$.prompt.submit`, `$.session.append` | Timers, queued prompts, and appended context. | Supports later nudges/idle work. Prompt submission starts model work and needs duplicate-run protection. Idle work is deferred, not free. |
| `classic.*` | Wraps the conventional hook events. | Can refresh state on clear/resume/fork even though mod `session.start` does not run again for those transitions. |
| `$.store`, `$.fs`, `$.process.run` | JSON store capped at 4 MiB total. File operations cap each file at 4 MiB. `fs.write` is not atomic. Process output is capped and marks truncation. | Do not use the key-value store as the long-session archive. Proposed Node helper writes atomic immutable chunks and returns bounded results. |

The detailed contracts above come from the fetched [public declarations](https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts), especially `SessionCompactInput`, `SessionCompactResult`, `SessionMessage`, `TurnStepInput`, and `ProcessRunInit`. General limits and methods also appear in the [mods reference](https://code.claude.com/docs/en/plugins/mods/reference.md). Only the replacement-result shape was exercised here.

## Installed-build probe

The tracked probe is `docs/research/probe`. `make probe` runs `claude --version`, `claude plugin validate`, and `claude plugin test`. The module returns `e.messages.slice(1)` from `session.compact`. The test supplies two messages and expects only the second. It does not stub the result or call `next` into a fake summarizer.

On 2.1.322, analysis recognizes the event and the test reports `1 pass, 0 fail`. This proves that the installed middleware loads the handler and accepts replacement messages at that boundary. It does not prove actual transcript installation, opaque-handle resolution, provider acceptance, recovery across resume, or interaction with other mods. The probe is unsafe for real sessions and must never be loaded with `--plugin-dir`.

The installed analyzer flags a gating hook without `.catch` in this deliberately minimal probe. The proposed product must handle errors explicitly. Catalog icon/install advice does not establish runtime behavior or permission to publish. The offline test mechanism is documented at [Test a mod](https://code.claude.com/docs/en/plugins/mods/test.md).

## Transcripts and native compaction

Claude Code stores [JSONL transcripts](https://code.claude.com/docs/en/sessions.md#where-transcripts-are-stored) under its configuration directory by project/session. The usual root is `~/.claude/projects/`. The path can differ through `CLAUDE_CONFIG_DIR` and other documented placement rules. Default retention is 30 days, and writes can be suppressed or locally garbage-collected. Use the supplied path, not a guessed project-path encoding. Never mutate these files as an integration technique.

[`/compact`](https://code.claude.com/docs/en/context-window.md) replaces older history with a structured summary and accepts focus instructions. Current `/rewind` can summarize a chosen portion. Auto-compaction approaches a model/configuration-dependent threshold. The [model reference](https://code.claude.com/docs/en/model-config.md#default-auto-compact-thresholds) lists current exceptions, including an approximately 967,000-token threshold for many native-million-token models and 200,000-token boundaries for some sessions. Do not hardcode a universal 95-percent rule or the blog's 200,000-token nudge.

After compaction, project-root instructions and auto memory reload. Hook context is summarized. Recent read/edited files can be re-read, and a compact-source SessionStart hook can restore facts. The [survival table](https://code.claude.com/docs/en/context-window.md#what-survives-compaction) lists exact caps. Native behavior can already help continuity, so a comparison must hold these mechanisms constant.

## Status line and settings

The [status-line command](https://code.claude.com/docs/en/statusline.md) receives JSON usage, cost, model, and transcript-path data. It renders UI text, not model context. Current usage can be null before the first request and immediately after compaction. It cannot rewrite history. claude-percy will not take over the user's `statusLine` merely to obtain measurements. The mod usage API avoids that conflict.

[Settings](https://code.claude.com/docs/en/settings.md) use managed, command-line, user, project, and local sources, with documented precedence and reload behavior. Plugin trust and organization policy can disable custom code. No plugin can promise operation despite those restrictions. This study neither installs a plugin nor edits any settings. A future installation requires Vedang's review, and unsupported hosts must report the limit rather than add hidden permission changes.

## Hard limits to carry into the design

The command-hook path cannot implement Pi-style selective historical edits. The mod path has a stronger compaction-boundary contract, but it does not expose arbitrary mutation on each model request. Normalized messages are not a complete archive of images or thinking. Opaque handles belong to one dispatch, not a durable identifier. Tool protocol validity and retained user corrections need independent checks.

The minimal probe establishes feasibility, not improved long sessions. The next milestone is a manual archive/recall/selective-edit round trip with failure recovery. Live validation and a paired continuity evaluation remain separate approval gates.
