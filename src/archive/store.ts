import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { canonical, type Message, stable } from "../projection/index.ts";
import { ArchiveFiles, privateDirectory } from "./files.ts";
import { alive, transaction } from "./lock.ts";

export const hash = (value: unknown): string =>
  createHash("sha256").update(stable(value)).digest("hex");

export interface Source {
  id: string;
  uuid: string;
  message: Message;
  sha256: string;
}

export class Store extends ArchiveFiles {
  readonly scopeId: string;
  constructor(scope: { sessionId: string; project: string }) {
    if (
      !scope ||
      typeof scope.sessionId !== "string" ||
      !scope.sessionId ||
      typeof scope.project !== "string" ||
      !isAbsolute(scope.project)
    )
      throw new Error("invalid_scope");
    const state = process.env.XDG_STATE_HOME || join(homedir(), ".local/state");
    if (!isAbsolute(state)) throw new Error("invalid_state_root");
    const scopeId = hash(scope).slice(0, 24);
    const archiveRoot = join(state, "claude-percy");
    const root = join(archiveRoot, scopeId);
    privateDirectory(archiveRoot);
    for (const path of [
      root,
      join(root, "sources"),
      join(root, "receipts"),
      join(root, "observations"),
    ])
      privateDirectory(path);
    super(root);
    this.scopeId = scopeId;
  }
  transaction<T>(action: () => T): T {
    return transaction(this.root, action);
  }
  needsReconciliation(): boolean {
    return (
      this.read<{ reconciliationRequired?: boolean }>("owner.json")
        .reconciliationRequired === true
    );
  }
  reconciled(): void {
    if (this.needsReconciliation())
      this.write("owner.json", {
        ...this.read<object>("owner.json"),
        reconciliationRequired: false,
      });
  }
  claim(): void {
    const owner = this.has("owner.json")
      ? this.read<{ hostPid: number; hostStartedAt: string; active: boolean }>(
          "owner.json",
        )
      : null;
    let hostStartedAt: string;
    try {
      hostStartedAt = execFileSync(
        "/bin/ps",
        ["-p", String(process.ppid), "-o", "lstart="],
        { encoding: "utf8", timeout: 1000 },
      ).trim();
      if (!hostStartedAt) throw new Error("missing_parent");
    } catch {
      throw new Error("host_identity_unavailable");
    }
    if (owner?.active) {
      if (owner.hostPid !== process.ppid && alive(owner.hostPid))
        throw new Error("scope_busy");
      if (
        owner.hostPid === process.ppid &&
        owner.hostStartedAt !== hostStartedAt
      )
        throw new Error("recovery_required");
      // An active lease has no timeout. Its durable identity stays unchanged
      // until release or takeover; refreshing it adds no ownership guarantee.
      if (owner.hostPid === process.ppid) return;
    }
    this.write("owner.json", {
      schema: 1,
      hostPid: process.ppid,
      hostStartedAt,
      active: true,
      reconciliationRequired: owner !== null,
      touchedAt: new Date().toISOString(),
    });
  }
  release(): void {
    this.write("owner.json", {
      schema: 1,
      hostPid: process.ppid,
      active: false,
      reconciliationRequired: true,
      touchedAt: new Date().toISOString(),
    });
  }
  sources(): Source[] {
    return this.names("sources").map((name) => this.source(name.slice(0, -5)));
  }
  source(id: string): Source {
    if (!new RegExp(`^${this.scopeId}-[a-f0-9]{24}$`).test(id))
      throw new Error("cross_scope_or_invalid_id");
    if (!this.has(`sources/${id}.json`) && this.has("expired.json"))
      throw new Error("evidence_expired");
    const record = this.read<Source>(`sources/${id}.json`);
    if (
      hash(record.message) !== record.sha256 ||
      `${this.scopeId}-${hash({ uuid: record.uuid, sha256: record.sha256 }).slice(0, 24)}` !==
        id
    )
      throw new Error("source_hash_mismatch");
    return record;
  }
  capture(uuid: string, message: Message): string {
    const normalized = canonical(message);
    const sha256 = hash(normalized);
    const id = `${this.scopeId}-${hash({ uuid, sha256 }).slice(0, 24)}`;
    const record: Source = { id, uuid, message: normalized, sha256 };
    if (!this.has(`sources/${id}.json`))
      this.write(`sources/${id}.json`, record);
    else this.source(id);
    return id;
  }
}
