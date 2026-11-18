# Durable marketplace repair

The installation procedure now uses `~/.local/share/claude-percy/marketplace`. The live installation is not repaired yet. Permission policy blocked the worker's writes outside the repository. Owner action is required before runtime acceptance.

## Cause and change

The November 18 audit found two real `SessionStart:compact` failures. Claude Code resolved Percy to the missing repository directory `.cache/local-marketplace/plugins/percy`. Its surviving installed cache did not rescue those hook calls. Cleanup of repository `.cache` directories is consistent with the failure, but the audit did not observe the deletion event.

The [installation guide](../install.md) now puts the marketplace outside cache-named folders and rebuildable `~/src` paths. It documents a user-scope reinstall with `--keep-data`, private registry backups, and explicit process restarts. It also requires a separate automatic-compaction smoke. No runtime code changed, and this repository has no installation script or installation tests.

## Completed checks

The worker restored the repository's existing frozen dependencies after cleanup removed `node_modules`. Dependency versions did not change. `make format`, `make check`, `make test`, `pnpm run build`, and `make plugin-test` passed. The offline suite passed 18 tests. The plugin transport suite passed two tests.

Existing informational output remains: three Biome suggestions, a Knip pattern hint, two fixture-type warnings, and an icon warning. These did not fail the gates. No paid model ran, so spend is USD 0.

Before attempting installation, the worker copied five registry/configuration files into a private ignored directory. A manifest records all 6,816 existing Percy state files. A later comparison found zero missing or changed files. No normal-state archive helper ran.

## Blocker and owner handoff

Policy refused the catalog/install chain before execution:

> path-outside-project-write (readOnly:!$CWD): dynamic write target cannot be verified as inside the project

The worker stopped the affected operation. It did not create the durable catalog, change plugin registration, uninstall Percy, or reinstall it. No alternate write path or indirect installer ran.

The ignored `.agents/plans/percy-repair/owner-install.fish` contains the exact owner commands. `fish --no-execute` passed. It makes fresh private registry backups, stages the built plugin, validates the catalog, and replaces only Percy's user-scope registration. It preserves plugin data and all native archives. It refuses an existing destination rather than overwriting an active catalog.

The local `.agents/plans/percy-repair/report.md` records the handoff and session identifiers. Its backup files can contain private configuration. Do not publish them. This note does not claim a completed installation.

## Runtime status

| Requirement | Status |
| --- | --- |
| Durable catalog and user-scope installation | Untested, blocked |
| Fresh process loads Percy from the durable path | Untested, blocked |
| Manual compaction writes archive and summary locator | Untested, blocked |
| Automatic compaction writes archive and summary locator | Untested, blocked |
| SessionStart after compact delivers note | Untested, blocked |
| SessionStart after resume delivers note | Untested, blocked |
| Actual recall returns text identical to the transcript | Untested, blocked |
| Existing archive/state preserved so far | Passed, all 6,816 files unchanged |

After owner installation, restart all Claude Code processes that loaded the old catalog. Also restart processes started before Percy was installed. Resume each session ID from its original working directory to preserve archive scope. Run the synthetic checks in fresh processes without `--plugin-dir`, with isolated smoke state and total model spend below USD 2.

The earlier [installed S6 smoke](installed-smoke-s6.md) established manual compact, resume, and exact recall on November 13. It does not establish this repair or automatic compaction. The worker remains available to complete those checks after the owner resolves the installation blocker.
