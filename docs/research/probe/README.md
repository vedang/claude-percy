# Offline capability probe

This is research evidence, not the product plugin. It removes the first message of a supplied test event and returns the remaining message list. Never load it into a real session. That behavior is intentionally unsafe outside the isolated test runner.

Run `make probe` at the repository root. The installed `claude plugin test` runner dispatches the event locally. It does not open a session, sign in, send a model request, or install this directory. The test has no stub for the compaction result. It protects one external contract: the installed middleware accepts a replacement list from `session.compact`. It does not prove that a real conversation resumes, that handles resolve, or that a provider accepts the replacement.

The source schema is `SessionCompactInput` / `SessionCompactResult` in https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts. The test checks the installed build rather than assuming that its schema matches GitHub. See the parent research note for the recorded CLI version and the remaining live gate.
