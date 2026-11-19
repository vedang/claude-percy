# Durable marketplace repair and installed smoke

The repair passed its bounded installed smoke on November 19, 2026. Percy loads from `~/.local/share/claude-percy/marketplace/plugins/percy`. Manual and automatic compaction both archive evidence and retain the locator. Compact and resume hooks deliver the note. Actual recall returns the complete transcript Read result exactly. Total reported spend is USD 0.1560722, below USD 2.

Automatic compaction used a lowered test-local threshold. Normal-threshold behavior and interaction with every saved user preference remain untested. This smoke establishes the installed lifecycle, not a productivity or cost improvement.

## Cause and repair

The November 18 audit found two real `SessionStart:compact` failures. Claude Code resolved Percy to the missing repository directory `.cache/local-marketplace/plugins/percy`. Its surviving installed cache did not rescue those hook calls. Cleanup of repository `.cache` directories is consistent with the failure, but the audit did not observe the deletion event.

The [installation guide](../install.md) now puts the marketplace outside cache-named folders and rebuildable `~/src` paths. It documents a user-scope reinstall with `--keep-data`, private registry backups, and explicit process restarts. No runtime code changed. This repository has no installation script or installation tests, so no test-only production seam was added.

Permission policy initially blocked the worker's catalog/install chain before execution. The worker stopped that step and supplied an inspectable fish script. Vedang ran it on November 19. The registry records the user-scope reinstall at `2026-11-19T04:12:46.533Z`. `claude plugin list --json` reports Percy `0.2.0`, enabled, with `readFromFolder` at the durable path. Its separate `installPath` still names Claude's managed plugin cache. Every smoke process independently reports the durable runtime path.

Five registry/configuration files were backed up privately before repair. The owner script made another timestamped backup before registration changes. A comparison at `2026-11-19T04:22:41Z` found all 6,816 pre-existing Percy state files unchanged, with zero missing or added files. The smoke used separate state and did not invoke a helper against normal archives.

## Isolation and procedure

Claude Code was `2.1.327`. Six sequential fresh `claude --print` processes used `sonnet`, which resolved to `claude-sonnet-5-5`, at low effort. The synthetic project and 110-line UTF-8 fixture lived under ignored `.agents/plans/percy-repair/smoke/`. No real conversation content entered prompts. No process used `--plugin-dir`.

Each process exposed only `Read` and `mcp__percy__percy_recall`. The verifier requires that every Read targets the fixture and that every recall-stage call targets Percy. Strict MCP configuration, no Chrome, and `dontAsk` permissions remained active. A throwaway configuration enabled installed Percy, disabled the personal Simple English plugin and automatic memory, and loaded no saved setting sources. No user permission policy changed. Built-in Claude plugins remained present. No subagent spawned, and there were no permission denials.

Manual stages read the fixture, resumed for native `/compact`, then resumed again for search and exact recall. Automatic stages used another session ID: read the fixture, resume for a short reply that triggered automatic compaction, then resume again for recall. Both sessions used the same synthetic working directory. Percy state used an isolated `XDG_STATE_HOME` under the smoke artifacts.

Only the automatic-compaction process set `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=0.1`. This lowered the threshold to exercise the native automatic dispatcher without filling a large context window. The transcript records `compactMetadata.trigger: auto`. The worker did not call the archive helper or manufacture a boundary. The override was not saved to user configuration and was absent during automatic-session recall.

## Results

| Requirement | Status | Evidence |
| --- | --- | --- |
| Durable catalog and user-scope installation | Passed | Owner reinstall, registry and runtime path agree |
| Fresh process loads Percy without missing-directory errors | Passed | All six startup inventories use the durable path |
| Manual compaction writes archive and summary locator | Passed | Four originals, correct scope, `trigger: manual` |
| Automatic compaction writes archive and summary locator | Passed with test-local threshold | Five originals, correct scope, `trigger: auto` |
| SessionStart after compact delivers note | Passed in both sessions | Successful attachments, 138 ms manual and 120 ms automatic |
| SessionStart after resume delivers note | Passed in both sessions | Successful `stream-json` hook responses with matching locators |
| Actual recall returns text identical to the transcript | Passed in both sessions | Two pages each, 12,326 exact UTF-8 bytes, final null cursor |
| Existing archive/state preserved | Passed | All 6,816 original files unchanged |
| Automatic compaction at the normal threshold | Untested | Smoke lowered the threshold |
| All saved user preferences together | Untested | Smoke used isolated per-process configuration |

The manual boundary occurred at `04:16:33.187Z`, with preTokens 9,521 and postTokens 1,295. Its session ID is `1b4a586c-f9b1-4fca-8246-0cf9020247a8`, with scope `296e6762b98c3367acd0514a`. The automatic boundary occurred at `04:17:16.871Z`, with preTokens 9,551 and postTokens 1,266. Its session ID is `a2796190-ed29-4204-b839-f18c1d26a410`, with scope `1533ec14c6ce45af4a7789e9`.

The independent verifier compares each archived original with its transcript row and block. It then compares every returned recall page with the original Read result, not with the archive's own text. Each model made one search call and two page calls. Both complete results contain every fixture line and match the original host-formatted Read-result bytes. Both have SHA-256 `94b31bc536b03e4e8dafa5959b86eb93edf6784f694b12a959e8bb52afb47469`.

Resume hooks appeared in `stream-json` as successful `hook_response` events, but not as new saved transcript attachments. The verifier uses those events as evidence of resume-note delivery. It uses saved attachments for compact-note delivery. No missing-directory error or Percy hook failure appeared.

## Spend and checks

| Stage | Session cumulative USD | Charged increment USD |
| --- | ---: | ---: |
| Manual read | 0.0250617 | 0.0250617 |
| Manual compact | 0.0555124 | 0.0304507 |
| Manual resume and recall | 0.0876042 | 0.0320918 |
| Automatic-session read | 0.0199306 | 0.0199306 |
| Automatic compact | 0.0401806 | 0.0202500 |
| Automatic resume and recall | 0.0684680 | 0.0282874 |
| Total | | 0.1560722 |

The six per-process budget ceilings totaled USD 1.85. The ledger charges each positive increment once because resumed-session costs are cumulative. All reservations completed and every process exited successfully. These are Claude-reported list-price amounts, not a reconciled provider invoice.

Before installation, frozen dependency restoration, `make format`, `make check`, `make test`, `pnpm run build`, and `make plugin-test` passed. The offline suite passed 18 tests and the plugin transport suite passed two. Existing Biome suggestions, a Knip pattern hint, fixture-type warnings, and an icon warning did not fail the gates. `node --check` passed the smoke runner and verifier. The independent live verifier and archive-preservation comparison passed. After the smoke, `make format`, `make check`, `make test` (18 tests), and `make plugin-test` (two tests) passed again.

## Artifacts and remaining owner action

The ignored `.agents/plans/percy-repair/report.md` contains the repair log and restart list. `smoke.mjs` records the runner. `verify-smoke.mjs` records the independent assertions. `smoke/ledger.json`, `smoke/verified.json`, and the six stage command, stream and stderr files preserve the results. Registry backups contain private configuration. Do not publish them.

Restart every Claude Code process that loaded the old catalog, plus sessions started before installation. Resume the same session ID from its original absolute working directory to retain archive scope. No existing long-running process was driven or restarted by this worker.

Percy is ready for Vedang's bounded mini testing after those restarts. The earlier [installed S6 smoke](installed-smoke-s6.md) remains a historical November 13 result. This repair adds observed automatic dispatch and exact recall after both lifecycle paths. It does not establish a real-use benefit, complete asynchronous transcript coverage, or idle-compaction timing. No push, publish, marketplace upload, ledger change, or policy change ran.
