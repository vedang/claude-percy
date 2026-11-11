# S2 implementation and checkpoints

The S2 offline implementation is complete and awaits Jeeves review. Do not install or load this candidate into a live session. The initial checkpoint below records the storage-only state at `980f11a9`. The attempt 2 sections supersede that checkpoint's outstanding-work list.

The delegated issue is `jeevesroot-2k4d.3` in the Jeeves ledger. Do not edit that ledger. S1 ends at `57d22f8a`, after Jeeves accepted the implementation for review. This worker continued on a fresh jj change without creating a branch.

## Initial checkpoint: storage layer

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

## Attempt 2: command latency repair

The expected resume point was verified: empty `rrktqlqr f20d52d8` on `zrupozor 980f11a9`. Jeeves's repeated timeout report supersedes the first checkpoint's claim that one passing suite established reliability.

A repo-local benchmark compared 25 real helper invocations per command with S1 source at `57d22f8a` and S2 at `980f11a9`. Mean status latency increased from 59.6 to 87.8 ms. Fresh capture latency increased from 69.2 to 96.6 ms. The fixed `/bin/ps` lookup averaged only 1.53 ms. The additional durable lock publication/removal and repeated unchanged lease writes caused most of the increase. No lock retry loop exists.

Transaction locks now publish complete owner records with atomic hard links without disk flushes. They coordinate live processes. They are not durable archive evidence. All durable archive writes still flush their files and directories. An unchanged active host lease is no longer rewritten for each helper call. Its identity still includes the parent PID and start stamp, and release/takeover still writes durable state. The lease has no timeout, so there is no activity deadline to refresh.

A fresh-state repeat measured S1 status/capture at 62.0/72.2 ms and repaired S2 at 66.9/83.5 ms (capture range 76.6–121.7 ms). These are local samples, not a cross-machine performance promise. No timeout or fixture changed. The existing escaping/pagination test and all safety tests remain intact.

`make format` passed. Ten consecutive `make test` commands each passed all 21 tests (unit suite durations 9.45–10.35 seconds). Another `make test` passed alongside `make check`. Both commands exited zero. Logs are `.cache/s2-review/test-01.log` through `test-10.log`, `concurrent-test.log`, `concurrent-check.log`, `baseline-timing.log` and `fixed-fresh-timing.log`. The focused pre-fix manual suite also passed locally. The recorded coordinator failures remain the regression evidence. No claim is made that it reproduced in this worker's one pre-fix run.

Policy rejected a batch command with dynamically constructed log targets before execution. The worker stopped that operation. Jeeves approved individual gates with literal repo-local log paths. The ten runs used that form.

Reconciliation, lifecycle and retention are still outstanding at this latency checkpoint.

## Attempt 2: durable reconciliation and crash matrix

Prepared receipts now contain the ordered canonical-message hashes for the before and proposed histories. A fresh `reconcile` command compares either complete prefix with current host history. Appended work does not invalidate an observation. The helper writes a separate observation with `installed`, `not_installed`, or `uncertain`. An uncertain observation blocks index, plan and apply. Read, search and status remain available. A later exact prefix can resolve uncertainty. If later history changes, a resolved observation still records the earlier result.

Each selective command checks unresolved receipts before proceeding. Consumed plans are never replayed. New explicit proposals receive unique intent IDs. Status derives its latest outcome from receipts and observations instead of a mutable `last.json` copy. This removes a second write that can disagree after a crash.

A replacement host persists a reconciliation-required gate in its lease. It can recall originals immediately. Before reusing a pending plan, fresh history must still pass the plan's prefix and permitted-suffix rules. A changed prefix consumes the old plan. A matching prefix permits the pending intent, but never a consumed preparation.

The crash fixture wraps existing storage writes and real file flushes in a separate ordinary Node process. It kills that process with SIGKILL after the selected real boundary. No production crash flags or fake durable write results exist. Tests cover temporary flushes and commits for sources and pending plans. They cover consumption before preparation and the receipt's temporary flush. They cover receipt commit before host installation and host installation before observation. They also cover the observation's temporary flush and commit. Temporary files never count as committed evidence. Tests also cover installed/not-installed/uncertain prefixes, appended work, later resolution, read-only recall, and live-parent death with matching or changed pending history.

The first reconciliation tests failed against the preceding product because `reconcile` was unknown and no observations existed. After implementation, `make format`, `make check` and `make test` pass with 33 tests across four files. The property selector remains empty. Logs are `.cache/s2-review/reconcile-{red,green,format,check,test}.log`. Lifecycle and retention remain outstanding.

## Attempt 2: lifecycle adapter

The adapter now opens and reconciles its archive at module startup and each main-session `classic.SessionStart`. The public contract lists startup, resume, clear, compact and fork sources. The adapter does not assume that mod `session.start` repeats on those transitions. `session.end` releases the ending scope before it delegates. Each transition resets armed and applying state. A generation check prevents an in-flight old helper response from returning a selective replacement after a transition.

The adapter keeps the prior scope identity until release completes. A new scope does not inherit source IDs or pending plans from the previous one. A fork's inherited host text remains unobserved in its new archive. Fresh history reconciles preparations on startup and on later unarmed turn boundaries. The adapter does not treat a returned replacement as an observation. Uncertainty disables selective work but does not disable the recall tool or native compaction.

The installed validator requires helpers that receive `$` to be declared at module scope. The lifecycle implementation uses module-level functions with an explicit per-registration state object to meet that contract. The first implementation used nested helpers and failed installed validation. That rejected shape was removed rather than bypassed.

Four lifecycle regressions first failed because leases stayed active and resumed preparations lacked observations. Tests now cover clear, resume and fork isolation, plus reset of armed intent. They cover resumed uncertainty with exact recall and later observation of an installed replacement. They also cover an in-flight response across clear. `make format`, `make check`, `make test` (38 tests), `pnpm run build`, and `make plugin-test` pass. The installed suite still has two transport tests. Its catalog icon warning remains. Logs use `.cache/s2-review/lifecycle-*.log`. Natural host event delivery and real resume persistence remain live gates. Retention is still outstanding.

## Attempt 2: retention and final offline proof

Lifecycle startup now runs a local `prune` command before it reconciles the current scope. The default is 30 inactive days, with no setting. A clean release records the inactivity start. If pruning detects a dead active host, it first records inactivity at the detection time. It then waits the full 30 days. This avoids treating a months-old active claim as months of inactivity. The worker reported this conservative choice to Jeeves before implementation.

Pruning visits only direct names that match Percy's scope-ID format inside its archive root. The command refuses caller-supplied target paths. Each candidate takes the same writer lock as helper transactions. Live hosts, busy or abandoned recovery locks, pending plans and unresolved preparations are skipped. Before deletion, pruning checks the entire candidate for symlinks, foreign owners, hard links and special files. It never follows a candidate outside the archive.

A private `expired.json` record stores the scope, source count, reason, pruning time and completion state. Pruning writes that record before deleting evidence. It retains the scope directory, owner record and transaction-lock path. This prevents competing helpers from acquiring locks in different directory instances. A crash during deletion leaves an incomplete record. Writes stay disabled until a later prune finishes the same cleanup. A completed record remains after deletion. Recall of a missing scoped handle reports `archived evidence expired after 30 days`. New observations can populate the scope again.

`src/archive/files.ts` now owns the shared private filesystem operations for active storage and inactive retention. Its paths cannot escape the supplied scope root. Newly created directory chains are flushed once, so a durable source does not depend on an unflushed parent entry. Existing directories add no repeated flush. Ordinary archive files still use private temporary writes, file flushes, atomic rename and directory flushes. These checks are not a sandbox against hostile same-user processes.

The retention suite covers both sides of the 30-day threshold, old active leases, real host death, busy writers, pending/prepared/uncertain/observed intent, and exact expiry errors. Boundary tests refuse out-of-root scope, directory and file symlinks, plus a multiply linked file. Their outside bytes and modes stay unchanged, and no expiry record is written for a refused candidate. Four more SIGKILL cases cover the expiry temporary file, committed incomplete marker, partial deletion, and committed completion marker. The first retention run failed because the prune operation did not exist. Exact failure-code assertions prevent unrelated generic failures from satisfying the boundary tests.

Final validation passed `make format`, `make check`, `pnpm run build`, and `make plugin-test`. The installed validator reports only the catalog icon warning. Both installed transport tests pass. Ten consecutive final `make test` runs each passed 56 tests across five files. Their unit-suite durations were 19.05–20.31 seconds. An eleventh run passed alongside `make check` at 19.83 seconds. No test deadline or pagination fixture changed. The property selector remains empty.

The final latency sample compared 25 real commands per operation. S1 status/capture averaged 64.1/74.8 ms. Final S2 status/capture averaged 72.6/82.5 ms. Parent identity lookup averaged 1.76 ms. The first sample at `980f11a9` was 87.8/96.6 ms. These local samples support the product repair, not a general performance guarantee.

Logs are `.cache/s2-review/final-test-01.log` through `final-test-10.log`, `final-concurrent-{check,test}.log`, and `final-{format,check,build,plugin,timing}.log`. Earlier red and focused logs remain beside them. The code remains offline-only. Real host parenting, natural lifecycle delivery, provider acceptance and extension-off resume remain live proof gates. No S3 work, model calls, installation, configuration changes or push occurred.

## Scope constraints

Continue offline only. No paid calls, live Claude sessions, `~/.claude` changes, plugin installation, dependency installation, push, or S3 work. Do not start other agents or drive Rex. The coordinator owns the Jeeves ledger.

The policy rejected `pnpm exec` earlier in this session. Jeeves approved the visible, lockfile-pinned `./node_modules/.bin/vitest` executable for focused runs and the existing Make gates. The policy also rejected interpreter code from stdin. Do not retry that operation through another route. Use `read` for source inspection. All current tests use real temporary directories under `.cache/tests`.
