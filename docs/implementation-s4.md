# S4: offline paired comparison

S4 adds a structural comparison against recorded native automatic compaction. It does not establish better task results, lower billed cost, or live persistence. S5 remains separate and requires Vedang's approval.

The worker verified the requested starting change, `mrsoquty 22a58f40`, on `dd590c6a`. The delegated issue is `jeevesroot-2k4d.5` in the Jeeves ledger. The worker did not edit that ledger.

## Decisions and permission

The brief permits local, offline reads of `~/.claude/projects/`. A policy guard rejected an inline Python metadata scan before execution. The worker stopped that operation and reported it to Jeeves.

Jeeves approved a committed, file-based scanner as a visible alternative. That scanner succeeded without another refusal. It writes extracted text only under ignored `.cache/evaluation/` and prints only counts and metadata. It never changes `~/.claude`.

The inventory contains 26 native automatic boundaries and no manual `/compact` boundary. Jeeves approved the automatic snapshots as the baseline that Vedang currently uses. The report names that arm `auto compaction (native)`. It does not call these manual snapshots.

Two boundaries lack a later recorded continuation request. They remain unavailable pairs. The other 24 use recorded prefixes, native summaries, preserved segments, and continuation requests. No native summary was invented.

Real-session Percy plans contain one deterministic batch of up to 16 eligible tool-result trims. They do not use a model-written note. Three synthetic development cases exercise trims, hand-authored collapse notes, and two successive edits. They have no native baseline.

## Implementation

`mrsoquty a58d551b` adds the evaluator, scanner, synthetic corpus, two evaluator-boundary tests, and the `make evaluate` target. The implementation does not change S1-S3 production behavior.

`scripts/scan-native-compactions.mjs` scans only the known Claude project directory. It ignores symlinks. It follows each boundary's logical parent chain to recover the visible prefix. A previous native summary ends that chain. The scanner verifies that the next summary descends from this boundary through the recorded attachment rows. It then adds the recorded preserved segment. A continuation must occur before the next boundary.

The scanner excludes hidden reasoning, images, and unsupported payloads from the extracted text. It retains supported visible text and tool blocks. Unsupported shapes keep an ineligible visible fingerprint in the Percy archive. The native context metric therefore covers visible text and tools, not the complete provider request.

The first scan freezes `.cache/evaluation/native.json`. Later `make evaluate` runs reuse that corpus. An explicit `node scripts/scan-native-compactions.mjs --refresh` replaces the frozen inventory. This is a dataset operation, not plugin configuration. Do not refresh during a comparison. The report records the corpus hash, fixture hash, source-tree hashes, Node version, and recorded Claude builds.

`scripts/evaluate.ts` invokes the real `execute` entry point from `src/archive/manual.ts`. It uses real private archive files, locks, source checks, plan validation, preparation receipts, paginated recalls, and reconciliation. It runs in one Node process, so helper latency excludes Node startup, stdin transport, and plugin routing. The production adapter also supplies the measured tool definitions and size-nudge text through its registration functions. No copied description catalog stands in for the adapter.

This offline replay assumes that Percy observes the supported prefix from its beginning. It does not claim that a late-loaded plugin can recover missing history. A supplied fresh projection establishes only offline reconciliation. It does not prove installation by a live engine.

## What the run measured

The frozen inventory contains 53 JSONL files and 116,316 rows. Its corpus hash is `61f7f4ad14a6972540f5729a636000f19311839b03ef89264423f089e2351a97`.

The final run completed 24 recorded pairs and three synthetic cases. Percy recovered all 18,073 captured real-session originals exactly. The synthetic cases recovered another 18 originals. The real prefixes also contain 2,584 unsupported visible rows. Those rows did not receive recall handles.

A fixed rule selects the first three unique commands, paths, and flagged error first-lines from each prefix. Values must be nonempty and no longer than 256 characters. The rule runs before either arm is scored. It selects 152 real-session details. Percy retains 151 literally in active context and makes all 152 active or retrievable. The recorded native projection contains 11 literally. These are availability counts, not correct answers. Native transcript rereads are not measured.

The single Percy trim batch retains 108,754 to 158,170 estimated context tokens across the real pairs. Native automatic compaction retains 2,934 to 6,198. Both estimates use serialized UTF-16 characters divided by four. This is not a provider tokenizer. The real-session Percy plan does much less compaction than native. The run does not justify a context-efficiency claim.

The report shows planning output, repair replies, exhaustive recall output, archive bytes, and helper latency for each arm where available. It also measures 349 estimated tokens for one inclusion of the actual Percy tool definitions. One size nudge measures 116. Repeated definitions and nudge frequency remain unknown.

The reported Percy total includes retained context, the identical continuation request, planning, the full recall audit, and one tool-definition inclusion. This is a partial structural total, not billing. Cache reads/writes, native summarization cost, model planning turns, and continuation input/output remain null. No paid model call ran.

Synthetic checks cover goal, latest correction, forbidden action, next step, exact command, error value, and absence of raw test proof. They measure whether evidence remains available. They do not measure task completion, forbidden-action failures, semantic continuity, or a model's use of that evidence.

## Reproduction and checks

Run `make evaluate` to reuse the frozen local corpus and regenerate `docs/research/offline-comparison.md`. On a fresh checkout, it first scans the local Claude project directory. If that directory is absent, it records the gap and runs the synthetic corpus. A refused or failed read stops the scan.

Run `node --experimental-strip-types scripts/evaluate.ts --fixture-only` for the synthetic cases without reading Claude transcripts. Its report and results stay under `.cache/evaluation/fixture-*`. It does not overwrite the real-session results or the committed report.

A full comparison performs about 20,000 captures and 18,000 paginated reads with real disk operations. Allow more than ten minutes on this host. One review invocation reached the worker tool's 600-second limit. No surviving process remained. A fresh invocation with a 1,200-second supervision limit completed successfully. The partial archive remains private in the ignored cache. No product timeout changed.

`make format` and `make check` pass. Four full `make test` runs pass all 84 tests across six files. Unit-suite durations range from 28.28 to 28.89 seconds. The property selector remains empty and supplies no property coverage. Final `pnpm run build` and `make plugin-test` also pass. The installed suite passes three offline tests on Claude Code 2.1.322. Its catalog icon warning remains. No live plugin load ran.

The new tests own distinct evaluator contracts. One exercises unavailable-baseline labeling, active versus retrievable evidence, two edits, and total accounting. The other exercises boundary ancestry through attachments, preserved-tail extraction, and exclusion of hidden text. Existing helper and adapter suites remain the owners of S1-S3 product correctness. No production seam was added solely for tests.

Logs remain under `.cache/evaluation/`: `format.log`, `check.log`, `test-01.log` through `test-04.log`, `evaluate-final.log`, `final-format.log`, `final-check.log`, `final-build.log`, and `final-plugin.log`. Private `results.json` contains the complete metrics. Private state directories contain the captured originals. None of that transcript text belongs in a commit, message, or public report.

## Remaining proof

No paid call, live Claude conversation, installation, configuration change, push, remote operation, or publication occurred. S5 did not start.

Manual native `/compact` pairs remain unavailable. Model-written planning quality, equal-budget task continuation, forbidden-action behavior, cache/billing totals, live handle resolution, restart persistence, and disabled-plugin resume remain unproved. These gaps require separate approval and evidence. The generated report states those limits before any release decision.
