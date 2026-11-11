# Verification record

Recorded on 2026-11-11 in the claude-percy working copy. These checks cover research artifacts, tooling, and one external middleware contract. They do not establish a working product or improved task quality.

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

## Not performed

No Claude conversation, paid API call, live compaction, resume test, local plugin installation, settings edit, push, remote operation, or publication occurred. No native/Percy comparison ran. The design gives a paired continuity protocol and labels missing offline baselines instead of inventing native summaries.
