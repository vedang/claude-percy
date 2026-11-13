# Local installation for Vedang

Jeeves owns installation. The S6 candidate uses native compaction with exact archive recall. The candidate passed the [registered gates](research/live-evaluation-s6-plan.md) in the two synthetic pairs recorded in the [S6 report](research/live-evaluation-s6.md). Jeeves then installed version `0.2.0` at user scope. The [installed smoke check](research/installed-smoke-s6.md) passed without `--plugin-dir`. Do not install on the strength of offline checks alone. S5's rejected selective-compaction path is removed.

No marketplace registration, plugin installation, or manual edit to `~/.claude` ran during S6. The commands below describe a local installation method, not completed installation.

## Prerequisites and review

Use Node.js 22.6 or later on PATH. The command hooks and recall mod run a local Node helper. Building uses the repository's existing pnpm dependencies. Add no dependencies or permission-policy changes.

Before installation, review snapshot-only archive coverage, private-data duplication and access-based 30-day retention. Percy captures supported visible text, tool arguments and text tool results before native compaction. Asynchronous transcript writes can omit recent content. Thinking, signatures and non-text payloads are not archived. A plugin runs with the user's authority and is not a sandbox.

The plugin ID is `percy`, version `0.2.0`. The local catalog name below is `percy-local`. Keep its directory after installation. A copied plugin does not track later repository edits automatically.

## Build and make a local catalog

From the repository, run:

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

If any gate fails, stop. The installed validator reports fixture type warnings and a catalog icon warning. A successful validator alone does not prove live persistence.

If `.cache/local-marketplace` exists, stop and inspect it before creating a replacement. Use a new catalog directory for the accepted build:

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

The copied plugin must include `.claude-plugin/plugin.json`, `hooks/hooks.json`, `hooks/register.ts`, executable `hooks/archive.mjs`, and `helper/native-cli.js` with its archive modules. The build creates ignored `plugin/helper/`. A source-only catalog without the helper is incomplete. Preserve the executable bit on the command-hook entry.

## Register and install only after accepted gates

These commands change Vedang's user-level installation. Only Jeeves runs them after accepting the S6 verdict:

```sh
claude plugin marketplace add /Users/vedang/src/vedang/claude-percy/claude-percy.root/.cache/local-marketplace --scope user
claude plugin install percy@percy-local --scope user
claude plugin list --json
```

Restart Claude Code without `--plugin-dir`, which can mask an installation failure. In `/plugin`, check that `percy@percy-local` is enabled at user scope. The only Percy model tool is `percy_recall`. The old index/plan tools and `/percy-apply` and `/percy-status` commands must be absent.

Use a harmless synthetic session to read a throwaway log, then run native `/compact`. Check that the command hook archives evidence and that the compacted context includes a short `Percy archive` locator. Restart with that session, search with `percy_recall`, then read the returned ID. Follow cursors to null and compare the original bytes. Disable the plugin and check that the native summary still resumes normally. A small boundary count alone does not prove restart behavior.

No custom settings are needed. State uses `$XDG_STATE_HOME/claude-percy/native-v1` or `~/.local/state/claude-percy/native-v1`. Do not copy the evaluation's repo-local XDG override into the normal shell. The old selective archive layout is not imported or removed.

## Disable or remove

To disable:

```sh
claude plugin disable percy@percy-local --scope user
```

Restart and check the disabled state in `/plugin`. Native summaries remain usable, but the recall tool is unavailable. To uninstall and remove the catalog declaration:

```sh
claude plugin uninstall percy@percy-local --scope user
claude plugin marketplace remove percy-local --scope user
claude plugin list --json
```

Restart and check that Percy is absent. The copied catalog and separate archive remain on disk until their owner removes them. Removing a catalog declaration is not a substitute for uninstalling the plugin.

Archive expiry runs on helper access. It removes evidence after 30 days without access and leaves an expiry record. Session starts, capture and recall refresh access. An open but idle session can lose evidence after 30 days. Disabling Percy also stops its cleanup. Do not delete evidence while a session needs it. This guide prescribes no broad deletion command.

## Sources

The installed CLI's plugin help defines the local flags. The official [installation guide](https://code.claude.com/docs/en/plugins/install) covers local catalogs and user scope. The [marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference) defines relative sources. The paired S6 study used session-only `--plugin-dir` loading. The follow-up [installed smoke check](research/installed-smoke-s6.md) tested catalog resolution and runtime activation after Jeeves's installation.
