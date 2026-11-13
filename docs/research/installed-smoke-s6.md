# Installed S6 smoke check

The installed plugin passed the smoke check. Spend was USD 0.0753559, below Jeeves's USD 1 follow-up cap. Combined S6 spend was USD 1.3929141, including the earlier probe and paired evaluation.

Jeeves installed `percy@percy-local` version `0.2.0` at user scope, then authorized this check. `claude plugin list --json` showed that version and its enabled state. The worker did not change `~/.claude`, install another copy or use `--plugin-dir`.

## Isolation and procedure

The fresh synthetic project directory was `.cache/installed-smoke/repo`. It contained a generated 110-line UTF-8 log. No real conversation or repository data entered the prompts. Claude Code was `2.1.323`, with `sonnet` resolving to `claude-sonnet-5-5` at low effort.

Three sequential, visible `claude --print` processes ran: read, native `/compact`, and restarted recall. Each used `--max-budget-usd 0.25`. Raw stream JSON, stderr, commands, results and ledger stayed under ignored `.cache/installed-smoke/`. All three processes exited successfully. No reservation remained unresolved.

The smoke used `--setting-sources ''` and a throwaway configuration that enabled only the installed Percy ID among personal plugins. It disabled automatic memory and the personal Simple English plugin. Strict MCP configuration, no Chrome and `dontAsk` permissions remained active. The only allowed file tool was Read. The model received instructions prohibiting agents, network, outside files and transcript reads. Percy state used a private XDG directory under the smoke artifacts.

This setup tested installed-catalog resolution and runtime activation without personal configuration changes. It did not test startup with every saved user preference. The separate plugin-list result showed saved user-level enablement.

## Evidence

The startup inventory identified the plugin source as `percy@percy-local`, version `0.2.0`. It resolved to `.cache/local-marketplace/plugins/percy`, through the installed catalog rather than a `--plugin-dir` argument.

The model read the entire log in one Read call. Native compaction succeeded with preTokens 7,633 and postTokens 1,242. The hook captured four supported visible originals in scope `c683aa53c6e16ad1fb090cfc`. The saved native summary contained the locator. Successful `SessionStart:compact` output contained the same locator.

The restarted process recorded successful `SessionStart:resume` output with that locator. The model searched `INSTALLED_SMOKE_RECORD`, selected the original Read result, and read both pages. The second page ended with a null cursor.

The independent verifier compared each page with the original tool-result text. It also compared the complete recovered UTF-8 bytes with that original. All 10,595 bytes matched. Every generated log line appeared in the original. This verifies the host's full Read-result text, including its line formatting, not just the bare fixture file.

Both startup inventories advertised exactly `Read` and `mcp__percy__percy_recall`. Neither advertised `percy_index` or `percy_plan`. Neither slash-command inventory contained `/percy-apply` or `/percy-status`.

| Stage | Reported cumulative USD | Charged increment USD |
| --- | ---: | ---: |
| Read | 0.0204827 | 0.0204827 |
| Native compact | 0.0474439 | 0.0269612 |
| Restart, search and full recall | 0.0753559 | 0.0279120 |
| Total | | 0.0753559 |

As in the paired study, resume costs are cumulative. The ledger charges each positive increment once. These are Claude-reported list-price values, not a reconciled provider invoice.

## Artifacts and scope

`.cache/installed-smoke/ledger.json` contains the three completed entries. `verified.json` records exact-byte, final-cursor, inventory and process checks. `initial.jsonl`, `compact.jsonl` and `recall.jsonl` preserve the observed hook events, summary and tool calls. Executable `run.mjs` and `verify.mjs` record the procedure and independent comparison. The generated fixture, configuration, command arguments, raw results and stderr remain alongside them.

No product code changed. This follow-up did not repeat the plugin-disabled resume, which passed twice in the [paired evaluation](live-evaluation-s6.md). It also did not test automatic compaction or every user preference. The requested installed read, native compaction, restart and exact-recall path passed, with obsolete tools and commands absent.
