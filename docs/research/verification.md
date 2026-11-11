# Verification record

Recorded on 2026-11-11 in the claude-percy working copy. The original checks cover research artifacts, tooling, and one external middleware contract. The S1 section adds implementation evidence from offline tests. None establishes live operation or improved task quality.

## Installed Claude contract

```text
$ claude --version
2.1.322 (Claude Code)

$ claude plugin validate docs/research/probe
./register.js hooks: session.compact
./register.js gating hook without .catch: session.compact
./register.js calls: nothing on $
Validation passed

$ claude plugin test docs/research/probe
(pass) installed engine accepts a replacement compaction message list
1 pass
0 fail
```

The validator also prints catalog advice about an icon and marketplace installation. No catalog submission or installation occurred. The probe is not safe for live use. The test returns a selected list directly, without stubbing a native compaction result. It does not resolve a real handle or send a provider request.

The fetched public declaration file has SHA-256 `003efd2eefbfa2ae00735148dc394c95c05965c7daea6c1cfa7af483dac6b6ea`. Source: https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts. Relevant public declarations include:

```ts
export type SessionCompactResult = SessionCompacted | SessionCompactSkipped;
// SessionCompacted.messages: readonly SessionMessage[]
// SessionCompactInput.messages: readonly SessionMessage[]
// A retained message's handle maps to the engine's whole message.
// A message without a handle is built from its role, text, and tool blocks.
```

This is a summary of the fetched schema, not an exported declaration from the installed binary. The installed offline result supplies separate evidence. A later approved interactive load must export the build's own declarations before release.

## Scaffold checks

`make format` passed. `make check` passed the frozen dependency check, formatting, lint, TypeScript, Knip, duplicate detection, and tagref. `make test` passed two release-tooling tests. Its property selector found no files and exited zero by explicit policy. No property, integration, continuity, or paid-model test is claimed.

`pnpm run build` passed before the final documentation commit. It compiled the version-only scaffold and staged its package. No mod bundle was built. The matching template was TypeScript, not the initially considered Go alternative. Jeeves created the new lockfile after the service dependencies were removed.

## Architecture artifacts

`make diagrams` generated six Excalidraw scenes and rendered six PNGs through an isolated headless Brave profile. Google Chrome is absent on this host, so the renderer now detects Brave, Chrome, or Chromium instead of assuming one path. All six PNGs were visually inspected. No existing browser session was attached.

`make docs` embedded six PNGs into each self-contained HTML page. The generated pages are ignored because they are about 1 MB each. Source HTML, PNGs, scenes, and generator scripts are tracked. Diagram 1 shows current evidence. Diagrams 2–6 are explicitly labeled proposals.

## S1 implementation evidence (2026-11-11)

S1 adds the `plugin` directory and the Node archive helper. The plugin ID is `percy`, because the installed validator reserves the `claude-` prefix. The product name remains claude-percy.

`make format`, `make check`, and `make test` pass after the S1 implementation. The suite contains 16 tests across three files: two release-tooling tests, eleven real helper-process tests, and three adapter/helper tests. The property selector remains empty. It supplies no product proof.

The helper tests recover exact text after a selective replacement. They reject changed history, split tool cycles, protected or recent rows, missing originals, and ambiguous unsupported content. Additional regression tests first failed on escaped JSON pagination, UTF-8 characters split across stdin chunks, unsupported rows borrowing a text-only identity, and recall-wrapper overhead. All now pass. Tests keep their archives in ignored `.cache/tests` folders.

The adapter tests use the production registration function and real helper processes. A supplied host boundary carries the fresh engine handles. These tests prove one-shot deferred dispatch, archive preparation before replacement, exact old-command recall, and native delegation after stale-plan or archive failures. They do not resolve handles inside a live Claude conversation.

`make plugin-test` passes `claude plugin validate plugin` and two offline installed tests on Claude Code 2.1.322. The validator reports one catalog-only warning for a missing icon. It reports explicit `.catch` handlers for the gating hooks. The tests prove native delegation, subagent bypass, deferred command dispatch, and acceptance of an explicit replacement-message event.

The installed runner rejects compaction from `command.run`. S1 records the exact diagnostic and the approved `turn.complete` deferral in `docs/implementation-s1.md`. The offline kit does not create engine messages for a plugin-initiated compaction request. Its test separates request routing from an explicitly supplied compaction event. Natural command-to-turn delivery, real handle resolution, and host installation remain live gates.

`pnpm run build` passes and stages the helper under ignored `plugin/helper`. A direct invocation of the compiled helper returns `ok: true` for `status`. That smoke invocation uses a repo-local `.cache/packaging-smoke` state root. No plugin load or installation occurs.

## S1 review: repeated unit runs

Jeeves reported one failure in the large Unicode recall test after `make check`. Two later runs passed. The original failure log was not retained, so its exact cause is not established.

Review runs did not reproduce that failure. The original suite passed alongside `make check`, in three parallel suites, and in six parallel suites. The recall test took 2.57 to 3.13 seconds in the parallel runs. Vitest 5 checks elapsed time against its default five-second deadline after a synchronous test returns. Repeated helper process startup left this test exposed to transient load.

The fixture now uses 101 newline records instead of 1,800. It still contains more than 64 KiB of UTF-8 text. The test also requires a continuation page at the 100-line limit. Every page still passes through a real helper process. No timeout, production code, or test coverage limit changed. Temporarily removing streaming UTF-8 decoding still makes the reduced fixture fail exact recovery. The decoder was restored before all final runs.

Ten consecutive full unit runs each passed all 16 tests. The recall test took 1.126 to 1.164 seconds. Another full unit run passed alongside `make check`, with the recall test at 1.154 seconds. A final `make test` passed all 16 tests and the empty property selector. `make format` and `make check` also passed.

Local logs and JSON reports remain under ignored `.cache/s1-review`. Files named `baseline-*` record review runs before the fixture change. Files named `fixed-sequential-1` through `fixed-sequential-10` record the ten consecutive runs. Files named `fixed-load-*` record the concurrent run. `utf8-mutation.log` records the deliberate decoder regression. These results reduce the timing risk but do not prove the cause of the unrecorded original failure.

## Not performed

No Claude conversation, paid API call, live compaction, resume test, local plugin installation, settings edit, push, remote operation, or publication occurred. No native/Percy comparison ran. The design gives a paired continuity protocol and labels missing offline baselines instead of inventing native summaries.
