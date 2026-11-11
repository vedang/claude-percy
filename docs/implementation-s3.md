# S3: tool-output trims, size nudges and plan limits

S3 is complete for offline review. Do not install this candidate or load it into a live session. Live persistence, provider acceptance and task quality remain unproved. S4 did not start.

The worker verified the requested starting change, `krxnvkml 1a24267d`, on `48471a73`. The delegated issue is `jeevesroot-2k4d.4` in the Jeeves ledger. The worker did not edit that ledger.

## Tool-output trims

The model uses `percy_index` to find result rows with an empty `trimReasons` list. It submits `percy_plan` with the index digest and a `trim` array of archive IDs. A plan contains either one collapse range or one trim batch. It cannot mix the two modes.

A batch selects up to 16 old result rows. Each row must save at least 1,000 estimated tokens after all recall pointers. Estimates use serialized characters divided by four, not provider counts. A row can contain several completed results.

Only observed, text-only result rows are eligible. The preceding assistant row must contain exactly the matching calls. Each call ID and result ID must occur once in the whole current history. Both rows need unambiguous archive coverage. Mixed human text, hidden content, incomplete calls, duplicate IDs, recent rows and unsupported shapes are ineligible.

At the compaction boundary, Percy replaces each selected result's text with a recall pointer. It preserves the result ID and error flag. It retains the call and every untouched row through fresh engine handles. It does not remove a call or rebuild untouched content.

S3 reuses S2's archive transaction. Plan submission checks durable originals. Application consumes the plan, checks fresh history, reads the affected originals again, then writes a preparation receipt before returning replacements. A later ordered history observation establishes installation, non-installation or uncertainty. Missing originals prevent a replacement. Preparation alone does not establish host installation.

## Plan limits

Jeeves agreed to the 1,000-token minimum per trimmed row and the existing collapse limits. Collapse plans retain the S1 limit of 16 source rows. Multi-row collapses cover at most half the eligible older history and at most 20,000 estimated tokens. A single row or one complete two-message tool cycle retains the reference's indivisible-unit exception.

A collapse must save at least one whole estimated token after the full note and recall wrapper. The calculation excludes unchanged outer JSON array brackets. Notes remain nonempty and limited to 4,000 characters. Recent history, protected rows, stale digests, unsupported content and split tool cycles still reject the plan.

Rejected edits return error codes and repair guidance. The guidance tells the model to select a smaller range, keep complete cycles, shorten its note or select larger outputs. No rejected plan changes context.

The recent budget remains approximately 20,000 tokens, bounded to one quarter of a smaller detected window. Plans retain the window used to build that budget. If the host exposes a new window, application uses it. Missing usage does not silently replace a known small-window budget with the larger default.

## Size nudges

The adapter adds a nudge to an existing user prompt through `prompt.submit`. A nudge asks the working model to index older work and propose one useful batch. It preserves the user's text and existing attached context. Applying the plan still requires `/percy-apply` and the established end-of-turn boundary.

The trigger is the smaller of 200,000 tokens and 70 percent of the earliest exposed boundary. Boundaries include the model window, the summary's `rawMaxTokens`, and its `autoCompactThreshold`. Thus a 200,000-token window normally triggers at 140,000 tokens. A smaller exposed compaction boundary advances the trigger.

Seventy percent comes from the approved design, not a measured quality optimum. It leaves planning room before the host's boundary. A fixed 200,000-token trigger is unsuitable for a 200,000-token Claude window. The recorded public model documentation describes 200K boundaries for some models and smaller compaction windows. The public declarations expose those windows and thresholds. The installed 2.1.322 offline runner accepts the summary call and prompt-context attachment. No authorized experiment measures natural native auto-compaction timing.

If the host reports tokens but no usable boundary, Percy assumes an 80,000-token window and triggers at 56,000 tokens. This conservative assumption matches S1's recent-budget default. Missing, nonfinite or nonpositive token usage produces no nudge. There is no configuration file.

The adapter requests only `usage({ breakdown: "summary" })`. It never requests `full`, which can call a token-count API. Index, plan and apply also use the smaller exposed window for their recent budget.

After a nudge, another needs at least 50,000 more tokens or a newly observed installed plan. A preparation receipt alone does not reset this limit. Dropping below the threshold rearms it. Lifecycle changes reset scheduling state. Generation checks prevent old asynchronous results from changing new scheduling state.

Queued prompts and prompts delivered into a running turn bypass nudges without consuming the interval. Only composer, bridge and SDK user requests qualify. Plugin prompts and other deliveries bypass them. Percy does not start a prompt, model call, timer or idle turn. Native compaction remains enabled.

## Commits and regression evidence

`krxnvkml f45b405f` adds trims, archive preparation and plan limits. `owsrwmrw 1c8a6152` adds size nudges and installed prompt routing. `zrunzxkr 8b253156` repairs detected-window retention and net-savings accounting.

New trim and linter cases failed before implementation in `.cache/s3-review/trim-red.log`. New nudge cases failed before implementation in `.cache/s3-review/nudge-red.log`. Two later regressions failed before repair in `.cache/s3-review/window-red.log` and `.cache/s3-review/savings-red.log`.

`tests/manual.test.ts` owns real helper-process and durable archive behavior. Its S3 cases cover exact recall, preparation, observed installation and unsupported trims. They also cover exact 999/1,000-token limits, invalid batches, mixed edit modes, missing originals and collapse limits. The window and savings regressions use the public helper boundary.

`tests/adapter.test.ts` owns fresh-handle retention, batched result replacement and scheduling through the production adapter with a supplied host boundary. Its nudge cases cover exact thresholds, smaller windows, fallback, unknown usage, queued input, throttling and observed-edit resets. `plugin/tests/nudge.test.ts` independently owns installed middleware transport. Its usage and prompt replies are transport fixtures, not live model or archive proof.

## Final acceptance

`make format`, `make check`, `make test`, `pnpm run build` and `make plugin-test` pass. The final local suite contains 82 tests. The installed suite contains three passing tests on Claude Code 2.1.322. The validator retains its catalog icon warning. The property selector is empty, so no generated-property coverage is claimed.

Ten consecutive `make test` commands exited zero. Each passed all 82 tests. Unit-suite durations ranged from 28.50 to 45.12 seconds. Literal logs remain in the ignored review directory:

```text
.cache/s3-review/final-test-01.log
.cache/s3-review/final-test-02.log
.cache/s3-review/final-test-03.log
.cache/s3-review/final-test-04.log
.cache/s3-review/final-test-05.log
.cache/s3-review/final-test-06.log
.cache/s3-review/final-test-07.log
.cache/s3-review/final-test-08.log
.cache/s3-review/final-test-09.log
.cache/s3-review/final-test-10.log
```

The hardening gates are `.cache/s3-review/hardening-format.log`, `.cache/s3-review/hardening-check.log`, `.cache/s3-review/hardening-test.log`, `.cache/s3-review/hardening-build.log` and `.cache/s3-review/hardening-plugin.log`. Final documentation gates use `.cache/s3-review/final-format.log`, `.cache/s3-review/final-check.log` and `.cache/s3-review/final-plugin.log`.

## Helper latency

The same repo-local benchmark measured 25 real helper invocations per command before and after S3. Each sample starts Node with type stripping, uses a repo-local archive and excludes one warmup call. Capture samples use fresh source UUIDs. The script remains at `.cache/s3-review/benchmark.mjs`.

Before S3, mean status latency was 67.1 ms and capture was 76.3 ms. After S3, status was 68.1 ms and capture was 76.8 ms. Status increased about 1.0 ms and capture about 0.6 ms. These local samples do not show a material startup regression. They do not measure a large-history index or plan. The raw samples are summarized in `.cache/s3-review/before-timing.log` and `.cache/s3-review/after-timing.log`.

## Boundaries and remaining proof

No paid call, live Claude conversation, plugin installation, configuration edit, push or publication occurred. No files under `~/.claude` changed. The reference pi-percy checkout and Jeeves decision ledger remained read-only.

Policy rejected a direct package-runner test command. The worker stopped that operation and asked Jeeves. Jeeves approved the pinned local Vitest binary with literal log paths. The worker used that binary for focused tests and the authorized Make targets for gates.

The implementation does not establish real engine-handle resolution, restart persistence, live provider acceptance or better task continuation. It does not compare Percy with native compaction. Idle paid turns remain deferred. S4 remains a separate task.
