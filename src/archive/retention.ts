import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { ArchiveFiles } from "./files.ts";
import { alive, transaction } from "./lock.ts";
import { unresolved } from "./reconcile.ts";
import type { Store } from "./store.ts";

interface Lease {
  hostPid: number;
  active: boolean;
  touchedAt: string;
}
interface Expiry {
  scopeId: string;
  reason: "inactive_30_days";
  prunedAt: string;
  sourceCount: number;
  complete: boolean;
}
const retentionMs = 30 * 86400000;

export function prune(store: Store): object {
  const archiveRoot = dirname(store.root);
  const pruned: string[] = [];
  const skipped: string[] = [];
  for (const scopeId of readdirSync(archiveRoot).filter((name) =>
    /^[a-f0-9]{24}$/.test(name),
  )) {
    const root = join(archiveRoot, scopeId);
    try {
      const files = new ArchiveFiles(root);
      transaction(root, () => {
        if (!files.has("owner.json")) return;
        const owner = files.read<Lease>("owner.json");
        const touchedAt = Date.parse(owner.touchedAt);
        if (!Number.isFinite(touchedAt) || typeof owner.active !== "boolean")
          throw new Error("invalid_retention_state");
        if (owner.active) {
          if (!alive(owner.hostPid)) {
            // Without a clean release, death time is unknown. Begin the full
            // inactivity period on detection, not at the original claim time.
            files.write("owner.json", {
              ...owner,
              active: false,
              reconciliationRequired: true,
              touchedAt: new Date().toISOString(),
            });
          }
          skipped.push(scopeId);
          return;
        }
        const previous = files.has("expired.json")
          ? files.read<Expiry>("expired.json")
          : null;
        if (previous?.complete && Date.parse(previous.prunedAt) >= touchedAt)
          return;
        if (
          previous?.complete !== false &&
          Date.now() - touchedAt < retentionMs
        )
          return;
        // Validate all paths before reading intent or deleting anything. This
        // refuses symlinks, foreign owners, hard links and special files.
        files.validateTree();
        if (
          previous?.complete !== false &&
          ((files.has("pending.json") &&
            !files.read<{ consumed?: boolean }>("pending.json").consumed) ||
            unresolved(files))
        ) {
          skipped.push(scopeId);
          return;
        }
        const record: Expiry =
          previous?.complete === false
            ? previous
            : {
                scopeId,
                reason: "inactive_30_days",
                prunedAt: new Date().toISOString(),
                sourceCount: files.names("sources").length,
                complete: false,
              };
        files.write("expired.json", record);
        // Keep the lock path stable. A helper waiting on this scope can never
        // acquire a second lock in a newly recreated directory during pruning.
        for (const name of readdirSync(root))
          if (!["owner.json", "writer.lock", "expired.json"].includes(name))
            files.remove(name);
        files.write("expired.json", { ...record, complete: true });
        pruned.push(scopeId);
      });
    } catch (error) {
      const reason = (error as Error).message;
      if (["transaction_busy", "recovery_required"].includes(reason)) {
        skipped.push(scopeId);
        continue;
      }
      if (
        [
          "symlink_state_path",
          "foreign_state_owner",
          "unsafe_state_file",
          "out_of_archive_path",
        ].includes(reason)
      )
        throw new Error("unsafe_prune_path");
      throw error;
    }
  }
  return { ok: true, pruned, skipped };
}
