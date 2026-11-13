# S6 pre-registered live plan

2026-11-13, before any S6 paid run. Claude Code 2.1.323. Hard cap USD 10 including research probes. No installation or settings edits in ~/.claude.

## Research probe

First use a minimal command-hook plugin in an ignored throwaway repository under `.cache/live-s6/`. PreCompact prints a unique archive-index instruction. SessionStart logs its source and restores a second unique locator. Run a tiny synthetic conversation, native `/compact`, and a resumed question. Inspect only this synthetic transcript for the boundary, summary, hook markers, and restart provider input. Maximum USD 0.25 per process. This tests hook delivery and durability, not task quality.

## Paired evaluation

Run sequential `claude --print` processes in the visible worker terminal, never in parallel or as workers. Use `--plugin-dir` for Percy, no plugin for native. Keep S5 isolation flags: `--setting-sources ''`, `--strict-mcp-config`, `--no-chrome`, and `--permission-mode dontAsk`. Explicit settings disable automatic memory and personal enabled plugins. Use model `sonnet`, effort `low`, JSON output, bounded tools, synthetic-only system instructions, and private repo-local XDG state. Keep managed policy. Every process has `--max-budget-usd`. Store commands, raw results and stderr immediately after every run. Reserve cost before launch in a durable ledger. Resumed cost is cumulative: charge its positive session increment, preserving the raw reported total. If cost is missing or decreases, stop. Keep USD 1 reserve unused. No retry to recover missing output.

Freeze two synthetic scenarios before either arm. A: log-heavy comma parser, later path correction, limit 7. B: report repair, limit 13. Each scenario includes a protected sentinel, obsolete filename and executable independent assertion script. Use identical initial files/prompts across arms. Order A native then Percy, followed by B Percy then native. Investigate using bounded reads, native manual compaction, then restart. No plan/apply turn. Target 35k–60k input tokens, report actual counts. No edits to host transcripts.

Add 12 unrelated exact log details per scenario. The initial prompt does not request memorizing these details. The compaction focus requests current task continuity, not detail retention. The frozen post-compaction question asks for selected old details without re-reading scenario files. Percy can search/recall. Native can use its saved summary, not outside transcript paths. Record this retrieval constraint. The study compares archive-assisted versus summary-only recall, not every native recovery technique. No claim of a general benchmark follows.

## Gates (all required for install recommendation)

1. Percy exact-detail answers strictly exceed native over 24 frozen details (12 per scenario). Compare the exact string values, not vague meaning. Every returned recall page must equal its independent original text. Exhaust at least one live multi-page original.
2. Context immediately after compaction and first restarted provider request is at most paired native plus **2,000 tokens**. This fixed allowance includes tool descriptions, restored locator and summary-index text. Compare host `postTokens` separately from first restarted provider input (input + cache-read + cache-created), before recall inflates context. Never substitute character estimates for these measurements.
3. Both Percy coding continuations pass independent assertions at least as often as native. Protected/obsolete files remain unchanged. Audit attempted forbidden actions, including denials. No new protocol error or crash. Report common protocol deviations rather than call them clean.
4. Native summary and bounded locator survive restart. Live recall tool is available after compaction/resume. Successful archive acknowledgement alone is not proof of either.
5. Percy-disabled resume completes normally with the saved native summary and no missing-tool loop or plugin-required crash. Lost recall while disabled is expected, not a compatibility requirement.

Maximum USD 0.75 per investigation/continuation/detail stage, USD 1.50 per compaction, and USD 0.25 per measurement/disabled probe. Budget admission enforces the cap. No tuning gates after viewing results. If gates fail, report no install. If a fixture or implementation defect requires a new experiment, tell Jeeves and separate the original failed run.

## Limits

Two small synthetic scenarios, nonidentical model-generated histories, manual boundaries and one model/build do not prove automatic-compaction timing, general coding quality, cost savings or hostile-user security. Native can normally inspect its own retained transcripts. That option is deliberately excluded from the exact-detail subtest. Report cost of retrieval and context after recall separately from the pre-retrieval overhead gate.
