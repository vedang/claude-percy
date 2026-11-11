# claude-percy tooling scaffold

This directory contains compiled version-only scaffold code. It is not a usable compaction plugin and is not published.

`node dist/cli.js --version` prints the build version. The library exports `version`. No archive, recall, or compaction API exists yet.

The research and proposed architecture live in `docs/research/` and `docs/architecture/` in the source repository. Implementation waits for Vedang's design review. Do not load the offline capability probe into a real Claude Code session.
