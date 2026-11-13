# Idle compaction: use Claude Code's built-in path

Research date: 2026-11-13. Task: `jeevesroot-2k4d.8`. Base: `a9c3229f`. Claude Code: `2.1.323`.

## Verdict and decision

Yes. Percy can archive evidence around Claude Code's built-in idle compaction without a new timer, model tool, or background agent.

The documented idle operation fires `PreCompact` with `trigger: "auto"`. Percy's existing hook accepts it. After compaction, `SessionStart` with source `compact` restores the archive locator. A locator is the short note that tells Claude how to retrieve archived evidence.

The offline replay passed capture, restoration, and exact retrieval through real helper processes. It recovered 12,274 bytes across three pages. This establishes Percy's behavior for the native idle event contract. It does not establish that a real idle timer fired in this spike.

Jeeves relayed Vedang's decision during the spike: use built-in `idleCompaction` and add no idle feature. Keep the installed Percy plugin unchanged. The remaining work is an owner-observed native idle acceptance run, not implementation of an eight-minute scheduler.

## When native idle compaction runs

The official [configuration reference](https://code.claude.com/docs/en/settings-reference#idlecompaction) specifies these conditions:

- The session runs in an interactive terminal, the VS Code chat panel, or a supported local/SSH Desktop Code session.
- Automatic compaction is enabled, and `idleCompaction` is not false.
- The conversation uses a one-hour prompt cache lifetime.
- Context reaches the default minimum of 200,000 tokens.
- About an hour passes since the last request, and the computer stays awake.

The [changelog](https://code.claude.com/docs/en/changelog) describes terminal timing as about 54 minutes. This is not eight minutes after the last keystroke. The native scheduler uses request/cache activity and its own safety conditions.

`CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS` can change the minimum, but values below 100,000 become 100,000. A 200K-window conversation can auto-compact before it reaches the default idle minimum. Do not lower the threshold or change personal configuration for this spike.

`DISABLE_AUTO_COMPACT` also disables idle compaction. A five-minute cache, sleep, insufficient context, policy, or disabled auto-compaction can prevent it. If these conditions fail, no Percy timer runs.

The reference Pi implementation is not the same feature. Read-only review of `/Users/vedang/src/ghoseb/pi-percy/pi-percy.root/extensions/percy/idle.ts` found an eight-minute timer, a 50,000-token minimum, and one model housekeeping turn. Its `index.ts` cancels on input or agent start and prevents repeated idle turns. None of that behavior needs a Claude port under Vedang's decision.

## Why the existing Percy hooks cover it

The official [hooks reference](https://code.claude.com/docs/en/hooks#precompact) explicitly lists idle compaction under the `auto` matcher. It also lists idle compaction under `PostCompact: auto`. The [context reference](https://code.claude.com/docs/en/context-window#what-survives-compaction) states that compact-source SessionStart hooks run again after compaction.

| Existing file | Relevant behavior |
| --- | --- |
| `plugin/hooks/hooks.json` | PreCompact has no matcher, so it accepts both manual and auto. SessionStart includes `compact` and `resume`. |
| `plugin/hooks/archive.mjs` | Executable Node entry point for the existing helper. |
| `src/native-cli.ts` | Maps every PreCompact event to capture. It does not restrict the trigger to manual. Maps SessionStart to archive status. |
| `src/archive/native.ts` | Captures a read-only transcript snapshot, publishes durable originals and index, and returns a bounded locator. |
| `plugin/hooks/register.ts` | Provides `percy_recall` in the current session/project scope. It does not initiate compaction. |

PreCompact stdout asks the summarizer to keep the locator. SessionStart independently restores it, so recovery does not depend solely on the summary following that request.

Percy does not change the transcript or replace native messages. An archive error prints a warning and leaves native compaction enabled. Thus “native compaction finished” alone does not prove that Percy archived evidence. Snapshot lag, unsupported blocks, and 30-day archive retention remain the S6 limits.

## Local evidence and limits

The installed executable resolves to `/Users/vedang/.local/share/claude/versions/2.1.323`. Its SHA-256 is `5432918d904a9b6afef7bb79d20df24d76052eabc1f41bceb84091d21f8889a7`.

Read-only inspection found native idle-compaction code and embedded release notes. There is no separate installed npm package changelog at this native executable location. The embedded notes include: “Fixed idle compaction replacing a conversation with a reply that was not a summary.” The fetched public changelog provides release context.

The embedded scheduler computes its deadline at 0.9 of the cache lifetime. Its refusal paths include `not_one_hour`, `small`, `prefix_changed`, `newer_request`, and `near_limit`. Its background summary path calls PreCompact with `trigger: "auto"` before the summary request. These are observations of this build, not APIs that Percy will call.

All new files and experiment state stayed under ignored `.agents/plans/idle-spike/`. No real transcript was read. No Claude conversation, hidden headless session, terminal input injection, package installation, or personal configuration change ran.

### Auto-event replay

The executable script in the appendix copied the repository plugin into the throwaway area. It used private archive state there and a synthetic transcript. It invoked the copied command-hook entry point in separate processes with these inputs:

1. `PreCompact`, `trigger: "auto"`, and `custom_instructions: null`.
2. `SessionStart`, `source: "compact"`.
3. `SessionStart`, `source: "resume"`.
4. A literal archive search, then exact reads through the final null cursor.

The capture returned one original. Both SessionStart outputs exactly matched the locator from capture. Search found the sentinel. Three read pages reconstructed all 12,274 UTF-8 bytes, including Unicode characters. The script compared the reconstructed text with the independent input, not another archive output.

This replay supplies hook input directly. It does not exercise Claude's event dispatcher, actual summary generation, idle timing, or a returning-user race. The [S6 evaluation](live-evaluation-s6.md) and [installed smoke](installed-smoke-s6.md) separately establish native manual compaction and restart on this build. They do not count as an observed idle run.

Artifacts are `verify-auto.mjs`, `auto.log`, `auto-results.json`, `auto-project/synthetic.jsonl`, `auto-state/`, and `percy-copy/` under the throwaway area. The native excerpts and executable inspector are `native-excerpts.json` and `inspect-native.mjs`.

### Other mechanisms considered

| Mechanism | Result and cost/risk |
| --- | --- |
| Built-in idle compaction | Selected. Native summarization costs tokens, but needs no Percy housekeeping turn or separate agent. Native code owns cancellation and stale-work checks. |
| Stop hook | Runs at the end of a reply, not eight minutes later. Blocking feedback can cause paid continuation loops. It is not a command dispatcher. |
| Notification `idle_prompt` | A conditional notification at about 60 seconds, not a reliable recurring timer. Notification output cannot request a native command. |
| SessionStart hook | On session start, resume, or compaction, restores context. It does not itself schedule later compaction. |
| Hook text containing `/compact` | Text is not an executed slash command. An instruction to the model does not guarantee native compaction. |
| Async command hook | Ordinary async output waits for another turn. `asyncRewake` can wake Claude on exit 2, but starts paid model work and adds lifecycle/race handling. Rejected. |
| CLI or Agent SDK | Can own a separate session and its input. No supported attachment-to-user-pane compaction command appears in installed CLI help. A resumed second process risks concurrent session writers and violates this task's no-hidden-session rule. |
| Model summaries or historical replacement | An external summary alone does not reduce the active session. S5 rejected persistent replacement behavior. Do not restore that path. |

A mod can use `$.clock.after` and `$.session.compact` between turns. A preliminary offline probe passed one-shot timing and edit cancellation with a mocked clock and stubbed host compaction. It did not prove live persistence. Public [API documentation](https://code.claude.com/docs/en/plugins/mods/api) and [types](https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts) describe that route, but Vedang explicitly rejected a new idle feature. No timer design or implementation follows.

The initial timer probe failed because the test runner required a host compaction stub. A second failure exposed missing fields in the synthetic prompt-edit event. After those fixture corrections, `claude plugin test .agents/plans/idle-spike/probe` passed 1/1. This is not live compaction evidence. The scratch validator passed with type/author/icon warnings and a directory-profile license advisory. None of this scratch plugin was installed.

## Cost and returning-user risk

[Prompt caching](https://code.claude.com/docs/en/prompt-caching#compacting-the-conversation) reuses an unchanged request prefix. Compaction creates a different conversation prefix, so the next turn rebuilds that cache layer.

Native idle compaction targets the period before the one-hour cache expires. The summary request can reuse warm history rather than process the full history after expiry. It still generates a paid summary. A later user turn processes the shorter context. No net saving is measured in this spike.

If the user returns or the prefix changes, a speculative summary can become unused. Native code performs stale-prefix and newer-request checks, but this spike did not test every race. Do not claim that background summarization is free or always installed immediately across all surfaces. The documentation describes a prepared summary that some surfaces use on the next message.

Percy's additional work is local disk I/O for supported visible originals and a short locator in context. It starts no model request. Recall later adds retrieved evidence to context. When Claude reads it, that consumes model tokens.

Spike model spend: USD 0.00 of the USD 3.00 budget. There are no unresolved paid runs. S6 spend is historical and is not charged again here.

## How Vedang can tell it worked

Use the existing installed `percy@percy-local` version `0.2.0`. No new Percy configuration is required. If the session does not meet the native conditions, the absence of idle compaction is not a Percy failure.

For an eligible session, leave Claude idle and the computer awake. In a terminal, look for `Compacted while idle, before the prompt cache expired`. VS Code and Desktop can show `Compacted using a summary written while you were away`. Desktop can require Verbose view.

Then ask Claude to use `percy_recall` with a literal distinctive phrase from before the idle period. Read the returned ID through every page until the cursor is null. Compare it with the original visible evidence. A locator or successful summary alone is insufficient.

If the recall tool is unavailable, make sure that Percy is enabled in `/plugin` and restart Claude. If an archive warning appears, keep the native summary but do not assume that exact evidence was captured. If the idle notice never appears, inspect eligibility before changing configuration.

## Remaining acceptance slices

There is no feature implementation plan under Vedang's decision. Two bounded verification slices remain:

1. Owner-observed native idle run. In an approved synthetic interactive session, meet the native size/cache conditions and wait for the native deadline. Do not override private timers. Record PreCompact auto, compact-source restoration, exact recall, and one restart. Stop paid work at the separately approved cap.
2. Returning-user observation. In an eligible synthetic session, return near the deadline. Make sure that Claude handles the user's message once and does not install stale history. If the host skips or only prepares a summary, record that outcome.

Acceptance requires exact recovered evidence, successful native continuation, and no duplicate user turn or Percy-initiated model turn. If an observed native idle boundary bypasses Percy, report the host build and event trace before proposing changes.

## Checks and reproduction

`make format`, `make check`, and `make test` passed in that order. A final `make check` also passed. The existing suite passed 18 tests across three files. The property selector was empty. `make plugin-test` passed 2/2 with the existing two fixture type warnings and one catalog icon warning. No production files or permanent tests changed.

From the repository root, reproduce the auto replay by saving the appendix as `.agents/plans/idle-spike/verify-auto.mjs`, then run:

```sh
chmod +x .agents/plans/idle-spike/verify-auto.mjs
./.agents/plans/idle-spike/verify-auto.mjs
```

The script uses literal paths for this checkout. It requires the existing built `plugin/helper/` and executable hook entry. It runs no model. Repeated runs reuse only the synthetic scope in the private throwaway state.

### Auto replay script

```javascript
#!/usr/bin/env node
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const root = '/Users/vedang/src/vedang/claude-percy/claude-percy.root/.agents/plans/idle-spike';
const project = root + '/auto-project';
mkdirSync(project, {recursive:true});
cpSync('/Users/vedang/src/vedang/claude-percy/claude-percy.root/plugin', root + '/percy-copy', {recursive:true});
const original = 'IDLE_AUTO_SENTINEL_43e9\n' + 'Synthetic visible evidence αβγ.\n'.repeat(350);
const scope = {sessionId:'1704fea5-0ef8-4411-8913-657ff83e007a',project};
const transcript = project + '/synthetic.jsonl';
writeFileSync(transcript, JSON.stringify({type:'user',sessionId:scope.sessionId,uuid:'synthetic-row-1',message:{role:'user',content:original}}) + '\n', {mode:0o600});
const outputs = [];
function run(input) {
  const result = spawnSync(root + '/percy-copy/hooks/archive.mjs', [], {cwd:project,env:{...process.env,XDG_STATE_HOME:root+'/auto-state'},input:JSON.stringify(input),encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stderr,'');
  outputs.push({input,stdout:result.stdout});
  return result.stdout;
}
const common = {session_id:scope.sessionId,cwd:project,transcript_path:transcript};
const pre = run({...common,hook_event_name:'PreCompact',trigger:'auto',custom_instructions:null});
assert.match(pre,/Keep this short archive locator in the summary\. Percy archive [a-f0-9]{24}: 1 visible originals captured\./);
const restored = run({...common,hook_event_name:'SessionStart',source:'compact'});
assert.equal(pre,'Keep this short archive locator in the summary. '+restored);
const resumed = run({...common,hook_event_name:'SessionStart',source:'resume'});
assert.equal(resumed,restored);
const query = JSON.parse(run({schema:1,scope,command:'recall',query:'IDLE_AUTO_SENTINEL_43e9'}));
assert.equal(query.matches.length,1);
const id = query.matches[0].id;
let cursor = 0, text = '', pages = 0;
do {
  const result = JSON.parse(run({schema:1,scope,command:'recall',id,cursor}));
  text += result.text; cursor = result.cursor; pages++;
} while(cursor !== null);
assert.equal(text,original);
writeFileSync(root+'/auto-results.json',JSON.stringify({ok:true,trigger:'auto',sources:['compact','resume'],pages,bytes:Buffer.byteLength(original),outputs},null,2));
console.log(JSON.stringify({ok:true,pages,bytes:Buffer.byteLength(original),locator:restored.trim()}));

```
