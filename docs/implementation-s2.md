# S2 checkpoint: scope ownership and private transactions

S2 is in progress. This checkpoint contains the first storage layer only. It does not complete the S2 acceptance criteria. Do not install or load this candidate into a live session.

The delegated issue is `jeevesroot-2k4d.3` in the Jeeves ledger. Do not edit that ledger. S1 ends at `57d22f8a`, after Jeeves accepted the implementation for review. This worker continued on a fresh jj change without creating a branch.

## Implemented at this checkpoint

Every helper command now takes an exclusive transaction lock before it reads or changes mutable scope state. The lock publishes a complete private owner record through an atomic hard link. A live lock holder rejects a competing helper. A dead holder can be reclaimed behind a separate exclusive recovery gate.

Normal acquisition checks the recovery gate before and after acquisition. This prevents a stale-lock reclaimer from racing a new writer. An abandoned recovery gate returns `recovery_required`. It is not automatically deleted. A process ID that is still alive also blocks reclamation. If the helper refuses selective work, native Claude work remains available.

Each archive scope records its host process ID in `owner.json`. The host is the helper's parent process. A different live host cannot use that scope. A dead host can be replaced. A fixed local `/bin/ps -p <parent-pid> -o lstart=` call records the parent start stamp. An active same-PID lease with a different stamp fails closed. Missing process identity also fails closed. The stamp has the precision that the local operating system provides, not a guaranteed globally unique process identity.

Owned archive directories use mode 0700. Durable files use mode 0600. Before access, the helper tightens insecure modes on its own files and directories. It refuses foreign ownership, symlink traversal, and non-regular or multiply linked state files. No files outside Percy's archive root are repaired.

A helper `release` command marks a scope inactive. The adapter does not call it yet. Lifecycle integration belongs to the next commit.

## Files and proof

`src/archive/lock.ts` owns transaction locks and local PID liveness. `src/archive/store.ts` owns private paths, leases, and transaction entry. `src/archive/manual.ts` wraps its command dispatcher in the transaction and lease. The adapter is unchanged.

`tests/safety.test.ts` adds five tests. Real long-lived parent processes prove live-host exclusion and takeover after death. A real killed lock holder proves transaction exclusion and stale-holder recovery. Other cases cover changed process start stamps, an abandoned recovery gate, private-mode repair, and refusal to follow a symlink outside the archive. The support programs are `tests/support/archive-host.mjs` and `tests/support/archive-lock-holder.mjs`. They are ordinary Node fixtures, not agents.

The initial ownership and permission tests failed against S1 for the intended reasons. The focused safety suite now passes. `make format`, `make check`, and `make test` pass with 21 tests across four files. The property selector remains empty. `pnpm run build` and `make plugin-test` also pass after the parent start-stamp guard. The installed validator reports only the catalog icon warning. Its two offline tests pass. These checks do not prove live process parenting or host persistence.

## Approved decisions and remaining work

Jeeves approved host-PID leases plus short transaction locks, no lease configuration, fresh-history reconciliation, and a 30-day inactive retention default. The worker reported the recovery-gate fail-closed choice and the added parent start stamp to Jeeves. At this checkpoint, no reply to those two refinements is recorded. Inspect pending coordinator messages before changing those choices.

Jeeves also requires pruning to stay inside Percy's own archive root. Pruning must write a small record with the scope, reason, and time. Recall of an expired handle must report `archived evidence expired after 30 days`, not a generic I/O error.

The next work must add reconciliation before a replacement can be reused across host or lifecycle changes. The current lock layer alone does not make prepared plans safe to reuse after a dead host. S1 still has a consumed plan and prepared receipt, but no observation record. Do not describe the checkpoint as crash recovery.

Continue test-first with these steps:

1. Add durable observation records for each prepared receipt. Compare fresh ordered message hashes against the before and proposed prefixes. Classify installed, not installed, and uncertain outcomes. Never replay a prepared plan. Refuse selective work for uncertainty while keeping evidence available for read-only recall.
2. Exercise each interruption point through real storage boundaries. Cover source writes, pending-plan writes, consumption before preparation, prepared receipt before the host edit, the host edit before observation, and interrupted observation. No test-only production crash flags or fabricated durable acknowledgements are permitted.
3. Add adapter lifecycle handling for resume, clear, fork, and session end. Reset armed and applying state. Release the old scope and open the new one. Read `.agents/plans/claude-code.d.ts` and the installed contract notes before choosing event shapes. The public types include `classic.SessionStart` sources `startup`, `resume`, `clear`, `compact`, and `fork`. A mod `session.start` runs once per process, not for every transition.
4. Add 30-day safe pruning with private tombstones. Skip live leases, busy transactions, pending plans, and unresolved preparations. Refuse symlink or out-of-root candidates. Record what expired and when. Prevent a prune from racing an active writer. Tests must keep all data under ignored `.cache` folders.
5. Update the README and verification record only after those paths work. Run `make format`, `make check`, `make test`, `pnpm run build`, and `make plugin-test`. Leave a fresh empty jj change after each small conventional commit. Run `br sync --flush-only` at the end, only in this project.

## Scope constraints

Continue offline only. No paid calls, live Claude sessions, `~/.claude` changes, plugin installation, dependency installation, push, or S3 work. Do not start other agents or drive Rex. The coordinator owns the Jeeves ledger.

The policy rejected `pnpm exec` earlier in this session. Jeeves approved the visible, lockfile-pinned `./node_modules/.bin/vitest` executable for focused runs and the existing Make gates. The policy also rejected interpreter code from stdin. Do not retry that operation through another route. Use `read` for source inspection. All current tests use real temporary directories under `.cache/tests`.
