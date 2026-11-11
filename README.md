# claude-percy

Design and tooling scaffold for selective compaction in Claude Code. No usable compaction plugin exists yet.

The proposed TypeScript mod lets the working model choose older material to shorten. It keeps the original text in a local archive. Claude Code's `session.compact` boundary installs the selected replacement messages. If no valid plan exists, native compaction remains available.

Start with [the study](docs/research/study.md), [the extension-point inventory](docs/research/claude-code-extension-points.md), and [the architecture guide](docs/architecture/README.md). The architecture pages label implemented evidence and planned components separately.

## Local checks

Use Node.js 22.6 or later, pnpm 12.4.1, and `tagref` on PATH. The independent contract probe requires Claude Code 2.1.322, the build checked during this study.

```sh
make init
make format
make check
make test
make probe
make diagrams
make docs
```

`make init` installs frozen development dependencies only. `make probe` runs the installed Claude Code test runner without a session or model. Never load `docs/research/probe` into a live session. It is a deliberately incomplete research probe.

`make test` currently runs two release-tooling tests and an empty property selector. It does not prove continuity or token savings. No settings, global plugins, credentials, or permissions are changed. Implementation and live use wait for Vedang's design review. See [SCAFFOLD.md](SCAFFOLD.md) for template provenance and omitted service components.
