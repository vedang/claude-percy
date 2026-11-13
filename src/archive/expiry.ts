import { readdirSync } from "node:fs";
import { join } from "node:path";
import { ArchiveFiles } from "./files.ts";
import { transaction } from "./lock.ts";

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

// No caller can supply a deletion target. Only direct native scope names are
// visited. Keep scope directories stable so writers share the same lock path.
export function expireInactive(base: string): void {
  for (const name of readdirSync(base)) {
    if (!/^[a-f0-9]{24}$/.test(name)) continue;
    const files = new ArchiveFiles(join(base, name));
    try {
      transaction(files.root, () => {
        const expired = files.has("expired.json")
          ? files.read<{ complete: boolean }>("expired.json")
          : null;
        const access = files.has("access.json")
          ? files.read<{ at: string }>("access.json")
          : null;
        const at = Date.parse(access?.at ?? "");
        const unfinished = expired?.complete === false;
        if (
          !unfinished &&
          (!Number.isFinite(at) || Date.now() - at < RETENTION_MS)
        )
          return;
        files.validateTree();
        if (!unfinished)
          files.write("expired.json", {
            scopeId: name,
            reason: "30 days without archive access",
            at: new Date().toISOString(),
            complete: false,
          });
        for (const source of files.names("sources"))
          files.remove(`sources/${source}`);
        if (files.has("index.json")) files.remove("index.json");
        files.write("expired.json", {
          ...files.read<object>("expired.json"),
          complete: true,
        });
      });
    } catch (error) {
      if (
        !(error instanceof Error) ||
        !["transaction_busy", "recovery_required"].includes(error.message)
      )
        throw error;
    }
  }
}
