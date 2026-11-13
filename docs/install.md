# Local installation for Vedang

Do not install the current candidate. The [S5 evaluation](research/live-evaluation.md) failed the installation gates on Claude Code 2.1.323. Live archive recall worked, but persistent selective compaction did not pass. Jeeves owns any later installation after an accepted verdict.

The steps below document a local installation method, not an installation that ran. The marketplace manifest example passed local validation. No marketplace was registered and no plugin was installed during S5.

## Prerequisites and review

Use Node.js 22.6 or later on PATH. The mod starts a Node helper. Building also requires this repository's existing pnpm dependencies. These steps install no dependencies, change no permission policy, and publish nothing.

Before installation, resolve the live persistence failure and prove the command-to-compaction route on Vedang's actual host. Make sure that every gate in `docs/research/live-evaluation-plan.md` passes. Review the retained local archive data and the 30-day inactive retention rule. A plugin executes with the user's authority and is not a sandbox.

The procedure uses a marketplace, a local catalog of plugins. The plugin ID is `percy`, and the catalog name below is `percy-local`. Keep the catalog directory after installation. A copied plugin does not automatically track edits to this repository.

## Build and make a local catalog

Run these commands from the repository on Vedang's Mac:

```sh
cd /Users/vedang/src/vedang/claude-percy/claude-percy.root
claude --version
node --version
make format
make check
make test
pnpm run build
make plugin-test
```

If any required gate fails, stop before installation. The 2.1.323 validator produced existing type warnings in plugin test fixtures and an icon warning. A successful validator alone does not prove live behavior.

If `.cache/local-marketplace` already exists, stop and inspect it before creating a replacement. Start with a new directory for the accepted build:

```sh
mkdir .cache/local-marketplace
mkdir -p .cache/local-marketplace/.claude-plugin .cache/local-marketplace/plugins
cp -R plugin .cache/local-marketplace/plugins/percy
printf '%s\n' '{
  "name": "percy-local",
  "owner": { "name": "Vedang Manerikar" },
  "plugins": [{ "name": "percy", "source": "./plugins/percy" }]
}' > .cache/local-marketplace/.claude-plugin/marketplace.json
claude plugin validate .cache/local-marketplace
```

Make sure that the copied plugin includes `.claude-plugin/plugin.json`, `hooks/`, and `helper/archive-cli.js`. The build creates the helper under ignored `plugin/helper/`. A catalog copied from source without that build is incomplete. The local preview used `.cache/install-preview`, not the installation directory above.

## Register and install after approval

These commands change Vedang's user-level Claude Code installation. Run them only after Jeeves accepts the repaired evaluation:

```sh
claude plugin marketplace add /Users/vedang/src/vedang/claude-percy/claude-percy.root/.cache/local-marketplace --scope user
claude plugin install percy@percy-local --scope user
claude plugin list --json
```

Restart Claude Code. Do not pass `--plugin-dir` during this activation test, because that can mask an installation failure. Open `/plugin` and make sure that `percy@percy-local` is enabled at user scope. The plugin must expose `/percy-status`, `/percy-apply`, and the `percy_index`, `percy_plan`, and `percy_recall` tools.

Run `/percy-status` in a harmless synthetic session. Make sure that it returns archive status rather than an unavailable message. This proves loading only. Before use on real work, repeat the accepted synthetic selective-edit, restart, exact-recall, and disabled-plugin-resume procedure. Require an observed `installed` outcome. Do not accept a prepared receipt or a smaller boundary count as persistence proof.

Percy needs no custom configuration. When `XDG_STATE_HOME` is set, the archive root is `$XDG_STATE_HOME/claude-percy`. Otherwise, it uses `~/.local/state/claude-percy`. Do not copy the evaluation's repo-local XDG override into Vedang's normal shell. Archived tool output can contain private project data.

## Disable or remove

To stop loading Percy without uninstalling it:

```sh
claude plugin disable percy@percy-local --scope user
```

Restart Claude Code. Make sure that the plugin is disabled in `/plugin`. To uninstall and remove the catalog declaration:

```sh
claude plugin uninstall percy@percy-local --scope user
claude plugin marketplace remove percy-local --scope user
claude plugin list --json
```

Restart again and make sure that Percy is absent. Removing the catalog alone is not a substitute for uninstalling the plugin. The local copied catalog remains on disk until its owner removes it.

Uninstallation does not establish deletion of Percy's separate archive root. Do not delete that root while a session needs archived evidence. Normal retention runs at Percy lifecycle startup and skips unresolved preparations. Disabling the plugin also stops that startup pruning. This document does not prescribe a broad archive deletion command.

## Sources

The installed CLI's `plugin install --help`, `plugin marketplace add --help`, `plugin disable --help`, `plugin uninstall --help`, and `plugin marketplace remove --help` define the local flags. The official [installation guide](https://code.claude.com/docs/en/plugins/install) documents local catalogs and user scope. The [marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference) defines relative plugin sources from the catalog root. S5 exercised validation and session-only `--plugin-dir` loading, not marketplace registration or installation.
