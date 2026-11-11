# Study: selective compaction and recoverable evidence

Research date: 2026-11-11. This note describes source code, not measured gains from claude-percy. No paid model calls ran.

## The blog's approach

[Automatic Compaction: How Shelley Keeps Going and Going Without Losing the Plot](https://blog.exe.dev/compaction), by Philip Zeyliger and Maisem Ali, was published on 2026-10-27. Its premise is that an agent repeatedly sends accumulated history to the model. Tool results often dominate that history. A larger context can increase cost and obscure the facts needed for the next task.

Shelley adds a nudge near 200,000 tokens. A nudge is a request to shorten older context. The working model receives an index of messages. It chooses tool results to trim and continuous message ranges to replace with notes. A linter rejects edits that save too little or change too much. The model can correct its request. After compaction, the conversation continues in place.

Shelley keeps an append-only message log in SQLite. Special compaction records describe replacements. The session runtime applies those replacements while it builds the model's next request. The original messages remain available through retrieval. The model therefore does not need to preserve every old detail in its active context.

The post contrasts this with two earlier designs. One started a fresh generation with a summary. The next also kept recent messages. Selective edits keep the parts that remain useful without forcing one summary to represent the whole past.

The post reports several weeks of use and a roughly $25 long session with four compactions. It shows a context/cost graph. This is an experience report, not a controlled comparison of task quality. The 200,000-token value is a reported default, not a universal optimum. The claude-percy evaluation must test continuity and cost against a native-compaction baseline.

## pi-percy source and review scope

The read-only checkout is `/Users/vedang/src/ghoseb/pi-percy/pi-percy.root`. Its working change is empty at `e5516af9`. The code parent is `52c8a660558688f78fb9efdf42895c0c7315b4c2`. `CHANGELOG.md` labels the latest release 1.1.2, dated 2026-11-09.

The review covered the README, changelog, extension entry point, tool handlers, view projection, validation, recall, nudge and idle scheduling. It also inspected the test inventory, faux-provider test driver, and representative compaction tests. It did not run the reference project's dependencies, tests, or model sessions. Source links below are paths relative to that checkout.

## Mechanisms and Pi extension points

| Mechanism | Source | Pi extension point and effect |
| --- | --- | --- |
| Load defaults and runtime state | `extensions/percy/index.ts`, `settings.ts` | `session_start` reads configuration, resets pending changes, and arms idle work. `model_select` warns about small windows. |
| Two model tools | `tools.ts`, `types.ts` | `registerTool` exposes `compact_in_place` and `recall`. The compaction tool is sequential and model-only. Recall is read-only. |
| Index and safe units | `index-render.ts`, `rows.ts`, `units.ts` | Tool calls and results share a row. Protected rows and the recent tail constrain valid edits. Small rows are folded to reduce index overhead. |
| Validation | `validate.ts`, `view.ts` | Rejects overlaps, split tool pairs, recent edits, oversized spans, unknown units, and notes that do not save space. It also checks provider-visible system boundaries. |
| Persistent projection | `branch.ts`, `view.ts`, `index.ts` | A tool queues drafts. `turn_end` appends a `percy-compaction` record and Pi `context_edit` entries after the tool batch. Pi applies those edits on later requests. |
| Token nudges | `nudge.ts`, `index.ts` | `turn_end` handles continuing tool batches. `before_agent_start` handles the next user turn after a final reply. Nudges wait behind queued input. |
| Native fallback | `index.ts`, `branch.ts` | Pi's own compaction stays enabled. The `context` handler filters stale indexes that native compaction retained. |
| Idle compaction | `idle.ts`, `index.ts` | `agent_settled` arms one timer. `input`, `agent_start`, and `session_shutdown` cancel it. `sendMessage` with `triggerTurn: true` starts housekeeping. |
| Commands and recovery | `commands.ts` | `registerCommand` adds status, toggle, manual compaction, debug, and rewind. Rewind asks the user before changing the active session branch. |
| Branch integrity | `branch.ts`, `index.ts` | `session_before_tree` cancels a jump into the middle of one compaction record/edit group. |
| User interface | `render.ts`, `index.ts` | Entry/message renderers show nudges, indexes, and compaction records without changing tool definitions. |

The current defaults nudge at 200,000 tokens, then at 50,000-token increments. They protect about 20,000 recent tokens. Idle compaction waits eight minutes and requires enough old content. These values suit the reference's model/window assumptions. Claude Code must derive a safe trigger from its actual window rather than copy the fixed 200,000-token trigger.

A successful edit is append-only. It changes the model-visible projection rather than overwriting original session rows. The completed compaction call and old nudge disappear from the active projection at a later compaction. Pi's native history support preserves the edits even without the extension loaded.

## Why it helps, and what it costs

The model doing the task knows which investigation ended and which facts still matter. It can trim repeated logs while keeping a user correction or an unfinished plan verbatim. Recent work stays intact. Exact old commands, IDs, and errors remain recoverable through `recall`.

Recall reads originals on the active branch, including history before Pi's native summary. It accepts message numbers, ranges, and note IDs. Search supports role/tool filters and bounded pages. It excludes thinking, nudges, recall calls, compaction calls, and scripts that call those tools. This limits repeated housekeeping text in results. It does not prove that a summary preserves all important meaning.

The source has one relevant privacy caveat. `recall.ts` renders a `bashExecution` command and output without checking `excludeFromContext`. `view.ts` respects that flag for provider-visible history. A Claude implementation must not copy that behavior. Data excluded from model context must not become available merely because it entered an archive.

Changing an old message invalidates the prompt cache from that point onward. pi-percy batches edits rather than rewriting on each request. Stable tools and append-only nudges preserve cache reuse between compactions. The idle path can wait beyond a short cache lifetime, but it still starts a model turn. “No second model” does not mean zero extra model usage. An idle turn and an index/repair exchange consume tokens.

## What the tests establish by construction

`test/harness.ts` creates a real in-process Pi session with a scripted faux provider. It captures the messages sent to that provider. It normalizes the faux usage accounting so that nudge tests use a meaningful size. This is stronger projection evidence than checking only a compaction record.

`test/pi-compaction.test.ts` checks that native compaction sees the edited view and that original output remains recallable. It also checks stale-nudge removal after native compaction. `test/session-model.test.ts` and `property.test.ts` generate sequences of session operations. Other suites cover queued input, tool pairs, system boundaries, branch jumps, reloads, recall search, and idle fences.

These files support the design of lifecycle tests. They are not evidence that an actual model makes better decisions after compaction. The Claude Code version needs both deterministic boundary tests and task-continuity evaluation.

## Consequence for claude-percy

The useful idea is selective, reversible loss with retrieval. A command-hook companion can keep retrieval but cannot install a selective historical view. Current Claude Code mods expose a closer route: a replacement message list at `session.compact`. The installed 2.1.322 test runner accepts that result shape. See [the extension-point inventory](claude-code-extension-points.md) for the exact evidence and its limits.

The proposed implementation keeps that edit at one explicit boundary. It archives evidence first, checks the plan, and preserves untouched engine handles. It does not intercept every request or silently rewrite transcript files. The design separates a verified middleware contract from an unproved live integration.
