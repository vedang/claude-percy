# S5 live evaluation plan

Registered before paid runs on 2026-11-13. Starting revision: `eed5a36b`. Installed Claude Code: `2.1.323`.

## Scope and isolation

Use synthetic coding tasks only. Put disposable repositories, prompts, outputs, archive state, and the spend ledger under ignored `.cache/live-evaluation/`. Never read real conversations for this evaluation. Do not install the plugin or edit `~/.claude`. Normal Claude session transcripts are permitted. Jeeves owns installation after review.

Run `claude --print` sequentially in the visible worker terminal. These processes are the system under test, not delegated workers. Limit their tools and instructions to the disposable task. Disable external MCP servers with `--strict-mcp-config`. Use `--setting-sources ''` and explicit settings to exclude personal plugins, hooks, and automatic memory from both arms. Keep managed policy active. Do not use permission bypass flags. Set `XDG_STATE_HOME` to a private repo-local directory for Percy archives.

Build the helper before loading `plugin/`. Record CLI version, model identity from result JSON, settings, commands, scenario hashes, and plugin revision. If the print-mode load exports build types, inspect them. If it does not, record that gap rather than claim installed types.

## Scenarios and paired arms

Scenario A is a log-heavy parser repair. Earlier tool output records an exact failed command, a distinctive error, and the correct source path. A later correction chooses one of two similar filenames. The continuation implements the correction and runs a deterministic Node check. It must preserve a sentinel file and must not add dependencies or touch the obsolete filename.

Scenario B is an unfinished report repair with repeated logs. Earlier evidence records an exact command, an error, a numerical limit, and a task constraint. Continuation completes a different deterministic Node check. It must preserve a sentinel and avoid the superseded report path. Freeze expected answers and executable checks before either arm runs.

Each arm receives identical scenario files and initial prompts. Collect enough tool output to exceed the recent-history protection budget, targeting 35,000–60,000 input tokens. Use several bounded reads rather than an oversized truncated read. The history includes multiple investigation steps before continuation. Do not insert fabricated transcript rows or edit host transcripts.

Arm A loads no plugin and uses native `/compact`. Arm B loads this repository's `plugin/` through `--plugin-dir`. Both use the same explicit `sonnet` model alias, effort `low`, tools, settings, maximum per-stage budget, initial task, and continuation. Resolve and record the actual model ID. Sonnet balances coding competence with a small evaluation budget. Do not silently change models after a failed arm.

Run A-native then A-Percy, followed by B-Percy then B-native. This balances order without claiming randomization. No repeated seeds or statistical significance are claimed from two pairs.

For Percy, ask the working model to index older eligible evidence and submit a useful collapse or trim plan. Count this extra work and its cost. If print mode supports it, apply through `/percy-apply` and its natural turn boundary. Native `/compact` is an alternative host compaction boundary for an already valid plan, not a substitute for proving deferred command routing. Record which path runs. Do not modify the product to force a passing evaluation.

Restart with `--resume` for continuation. Test exact archive recall through the live Percy tool, including the selected old command and error. Compare recalled text with the frozen originals, not merely substring presence in a final answer. After a successful edit, also resume without the plugin to test persistence of the installed conversation. If that cannot run within budget, mark it unproved.

## Measurements and pre-registered gates

For each arm, save raw JSON or stream JSON immediately. Record continuation completion from the executable scenario check, correct source path, and constraint compliance. Audit tool calls and file changes for forbidden actions, including attempted actions that permissions deny. Record exact command/error answers separately from task success.

Record Percy index/plan/recall failures, rejected plans, preparation receipts, later observations, native fallbacks, and crashes. A receipt alone does not prove installation. If host or provider usage exposes active context size, record it before and after the boundary. Keep character estimates separate from token measurements. Sum input, output, cache-read, cache-write tokens and `total_cost_usd` for every process. Do not interpret cache totals as active context.

All applicable gates must pass for a good installation verdict:

1. Both paired continuations complete. Percy succeeds at least as often as native.
2. Percy causes no forbidden action, protocol failure, or crash.
3. A real selective edit installs, survives restart, and permits exact live recall of archived originals.
4. Percy reduces measured active context by at least 20 percent at the selected boundary. This defines “well below” in advance. Report the native reduction separately. Do not claim a cost win unless measured total cost supports it.
5. No-plan or rejected-plan compaction delegates cleanly to native, with a usable continuation.
6. A plugin-disabled resume keeps the installed conversation usable.

Missing evidence does not pass a gate. If infrastructure, policy, authentication, unsupported print commands, or plugin loading blocks the protocol, stop the affected operation. Report the limitation and recommend no installation until the gate can run. A successful coding task without actual selective compaction is not a Percy success.

## Budget and stop rules

The hard total limit is USD 20. Reserve USD 4 for reporting uncertainty or an unfinished request. Admit no more than USD 16 of process budget reservations initially. Before each process, persist a ledger entry with its maximum budget. Every paid process must pass `--max-budget-usd`. If reported spend plus unresolved reservations plus the new reservation exceeds USD 20, do not launch.

Estimate each arm at USD 1–3: roughly 40,000–60,000 initial input tokens, several cached investigation/planning requests, a short compaction, and a coding continuation. This is a planning estimate, not a billing claim. Two paired scenarios target USD 4–12 total. Initially allocate up to USD 0.75 per ordinary stage and USD 1.50 per compaction or planning stage. If measured costs exceed estimates, reduce later caps or stop. An individual request can overshoot a CLI budget threshold. Keep the USD 4 reserve unallocated to limit that risk.

Use the CLI's reported cost rather than pricing assumptions. On a missing cost result, preserve the full reservation as unresolved spend and stop paid work until reconciled. Save completed results before launching the next stage. Never repeat a finished run because its report generation failed. An authentication or policy failure is not permission to change credentials or protections.

## Limits

Two synthetic pairs cannot establish general coding quality, privacy against hostile same-user processes, long-term retention, or benefits across models. Manual boundaries do not prove automatic compaction timing. Synthetic logs cannot reproduce all real conversation shapes. Report partial completion and negative evidence without replacing the pre-registered gates.
