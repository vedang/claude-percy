# claude-percy

claude-percy implements selective compaction in Claude Code, with archived tool-output trims and size nudges. Compaction replaces older history with a shorter note. Percy keeps captured originals in a local archive so the model can recall exact evidence later.

Do not install this candidate. The [S5 live evaluation](docs/research/live-evaluation.md) failed its installation gates on Claude Code 2.1.323. Live exact recall worked, and a planning defect was repaired. Persistent selective compaction did not pass. Testing cost USD 1.7672726 against a USD 20 cap. No installation or manual configuration change occurred. No quality or cost improvement is established.

## Manual flow

The plugin ID is `percy`. Claude Code reserves names that start with `claude-`.

The model calls `percy_index` to get stable source IDs, eligibility reasons, and a digest of the current history. A digest detects changes to the indexed history. The model then calls `percy_plan` with one completed range and a shorter factual note. Alternatively, it submits a `trim` array of up to 16 old result-row IDs. It cannot mix these modes. Plan submission does not change context or request compaction.

A trim replaces result text with an archive pointer. It keeps the matching call, result IDs and error flags. Only observed, adjacent, completed text-only tool cycles qualify. Each selected row must save at least 1,000 estimated tokens after recall pointers. The linter rejects invalid edits and gives repair guidance.

The user command `/percy-apply` arms one request. It says that the request applies at the end of the next turn. A separate `turn.complete` handler requests compaction without starting a model turn. New user input or unrelated tool work invalidates the plan. Without a valid plan, Percy delegates to native compaction. The installed offline runner tests this dispatch. S5 observed `turn.complete` after print-mode model turns, but not after command-only print runs. An armed request did not apply before that process exited. Interactive command routing remains unproved.

At the compaction boundary, Percy keeps untouched messages through fresh engine handles. These handles identify whole messages inside that event. Percy archives every affected original before it returns a replacement. `/percy-status` distinguishes a pending plan, a prepared replacement, and a later observation of host history. A prepared replacement alone does not prove installation. A later matching history prefix records `installed` or `not_installed`. A mismatch records `uncertain` and disables selective work. Exact recall and native compaction remain available.

The model calls `percy_recall` with an archive ID to recover exact captured text. It can also search with a literal query. Read and search results include continuation cursors for more output. Percy does not promise recovery of unobserved history, images, or hidden reasoning.

The helper detects its archive location from the operating system. It uses `$XDG_STATE_HOME/claude-percy` or `~/.local/state/claude-percy`. It needs no plugin configuration. Tests keep all archive data under this repository's ignored `.cache/tests` directory.

## Size nudges

Percy adds a planning reminder to an existing user prompt near the smaller of 200,000 tokens and 70 percent of the detected boundary. It respects smaller exposed compaction windows and thresholds. For a 200,000-token window, the normal trigger is 140,000 tokens. The adapter reads free summary usage only.

If tokens are known but the window is unavailable, Percy assumes 80,000 tokens and triggers at 56,000. Unknown token usage produces no nudge. Another reminder needs 50,000 more tokens or a newly observed installed edit. Queued input takes priority. Percy starts no idle turn or separate model call. Applying a plan still requires `/percy-apply`.

## Archive safety and retention

Each archive scope binds one session ID to one project directory. Percy records the host PID and its local process start stamp. A competing live host cannot use that scope. A short exclusive lock protects each helper transaction. A dead writer's lock can be reclaimed behind a separate recovery gate. A reused PID or an abandoned recovery gate fails closed. The local process stamp is not a globally unique identity.

Percy never replays a prepared replacement. After a host change, fresh history must reconcile saved intent before a pending plan can be used. Clear, resume and fork release the old scope and reset armed requests. An in-flight old response cannot return a selective replacement in a new scope. Forked history does not inherit archive coverage or source IDs.

Archive directories use mode 0700 and files use mode 0600. Percy refuses symlinks, foreign ownership and multiply linked state files. These checks protect the archive from accidental traversal. They are not a sandbox against a hostile process running as the same OS user.

At session lifecycle starts, Percy prunes evidence after 30 inactive days. A clean session end starts the inactivity period. If Percy detects a dead host without a clean session end, the full inactivity period starts at detection. Live hosts, busy transactions, pending plans and unresolved preparations are not pruned. Unresolved intent can therefore retain evidence beyond 30 days.

Pruning accepts no filesystem target from a caller. It stays inside Percy's archive root and uses the same scope lock as a writer. It keeps a small private expiry record with the scope, source count, reason and time. It keeps the scope directory so the lock path stays stable. Missing old handles in an expired scope report `archived evidence expired after 30 days`. New observed evidence can use that scope again. Interrupted pruning blocks writes until a later lifecycle start completes cleanup.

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

## Offline comparison

Run `make evaluate` to compare Percy with recorded native automatic compaction. The first run reads local Claude transcripts under `~/.claude/projects/`. It freezes the extracted corpus under ignored `.cache/evaluation/`. Later runs reuse that corpus. No model call or live Claude session runs.

The target writes only counts and metrics to [the comparison report](docs/research/offline-comparison.md). All extracted text and archives stay in the private cache. Do not commit or publish that cache. A full run uses real disk operations and can take more than ten minutes.

For a synthetic run without transcript access, run `node --experimental-strip-types scripts/evaluate.ts --fixture-only`. Its outputs stay in the cache. Read [S4 decisions and limits](docs/implementation-s4.md) before interpreting either run. Evidence availability is not task quality. The recorded baseline is automatic compaction, not manual `/compact`.

## Design and evidence

Read [S1 decisions and limitations](docs/implementation-s1.md), the [S2 implementation and checkpoints](docs/implementation-s2.md), [S3 decisions and evidence](docs/implementation-s3.md), [S4 comparison](docs/implementation-s4.md), [S5 live evidence and repair](docs/implementation-s5.md), and the [verification record](docs/research/verification.md). The [local installation guide](docs/install.md) is conditional on passing the live gates. It is not approval to install the current candidate. The original [study](docs/research/study.md), [extension-point inventory](docs/research/claude-code-extension-points.md), and [architecture guide](docs/architecture/README.md) explain the design. The architecture proposal predates S1. Its S1 correction records the installed host constraints.
