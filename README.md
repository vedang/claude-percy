# claude-percy

claude-percy has an S1 implementation for manual selective compaction in Claude Code. Compaction replaces older history with a shorter note. Percy keeps captured originals in a local archive so the model can recall exact evidence later.

S1 passes offline tests. It is not approved for live use or installation. No live Claude session, paid model call, configuration change, or installation ran during this work. Locks, crash recovery, lifecycle handling, retention, and purge remain S2 work. Token savings and better task results are not measured.

## Manual flow

The plugin ID is `percy`. Claude Code reserves names that start with `claude-`.

The model calls `percy_index` to get stable source IDs, eligibility reasons, and a digest of the current history. A digest detects changes to the indexed history. The model then calls `percy_plan` with one completed range and a shorter factual note. Plan submission does not change context or request compaction.

The user command `/percy-apply` arms one request. It says that the request applies at the end of the next turn. A separate `turn.complete` handler requests compaction without starting a model turn. New user input or unrelated tool work invalidates the plan. Without a valid plan, Percy delegates to native compaction. The installed offline runner tests this dispatch. Natural event delivery still needs separate live approval and proof.

At the compaction boundary, Percy keeps untouched messages through fresh engine handles. These handles identify whole messages inside that event. Percy archives every affected original before it returns a replacement. `/percy-status` distinguishes a pending plan from a prepared replacement. Neither state proves that the host installed the replacement.

The model calls `percy_recall` with an archive ID to recover exact captured text. It can also search with a literal query. Read and search results include continuation cursors for more output. Percy does not promise recovery of unobserved history, images, or hidden reasoning.

The helper detects its archive location from the operating system. It uses `$XDG_STATE_HOME/claude-percy` or `~/.local/state/claude-percy`. It needs no plugin configuration. Tests keep all archive data under this repository's ignored `.cache/tests` directory.

## Local development

Use Node.js 22.6 or later, pnpm 12.4.1, and `tagref` on PATH. The installed plugin tests ran on Claude Code 2.1.322. No dependency or plugin installation is part of the commands below.

```sh
make format
make check
make test
pnpm run build
make plugin-test
```

`pnpm run build` compiles the Node helper and stages it in ignored `plugin/helper`. The mod runs the helper through a fixed Node command with JSON on stdin. It does not import Node APIs into the mod runtime. Build the helper before any future approved plugin load.

`make test` runs real helper processes and the adapter against a supplied host boundary. `make plugin-test` runs the installed validator and offline middleware tests without a conversation or model. The property selector is still empty. No property coverage is claimed.

`make probe` retains the independent research probe. Never load `docs/research/probe` into a live session. Its deliberately incomplete handler removes a message without an archive.

## Design and evidence

Read [S1 decisions and limitations](docs/implementation-s1.md) and the [verification record](docs/research/verification.md). The original [study](docs/research/study.md), [extension-point inventory](docs/research/claude-code-extension-points.md), and [architecture guide](docs/architecture/README.md) explain the design. The architecture proposal predates S1. Its S1 correction records the installed host constraints.
