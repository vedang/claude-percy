import { canonical, type Message } from "../projection/index.ts";
import type { ArchiveFiles } from "./files.ts";
import { hash } from "./store.ts";

export interface Receipt {
  planId: string;
  beforeHashes: string[];
  proposedHashes: string[];
  originalIds: (string | null)[];
  preparedAt: string;
  outcome: string;
}
interface Observation {
  planId: string;
  observedAt: string;
  observedDigest: string;
  outcome: "installed" | "not_installed" | "uncertain";
}

function receipts(store: ArchiveFiles): Receipt[] {
  return store
    .names("receipts")
    .map((name) => store.read<Receipt>(`receipts/${name}`));
}

export function lastOutcome(store: ArchiveFiles): Receipt | Observation | null {
  const latest = receipts(store)
    .sort((a, b) => a.preparedAt.localeCompare(b.preparedAt))
    .at(-1);
  if (!latest) return null;
  const name = `observations/${latest.planId}.json`;
  return store.has(name) ? store.read<Observation>(name) : latest;
}

export function unresolved(store: ArchiveFiles): boolean {
  return receipts(store).some((receipt) => {
    const name = `observations/${receipt.planId}.json`;
    return (
      !store.has(name) || store.read<Observation>(name).outcome === "uncertain"
    );
  });
}

export function reconcile(store: ArchiveFiles, messages: Message[]): boolean {
  const hashes = messages.map((message) => hash(canonical(message)));
  const matches = (prefix: string[]) =>
    prefix.length > 0 &&
    prefix.length <= hashes.length &&
    prefix.every((value, i) => value === hashes[i]);
  let certain = true;
  for (const receipt of receipts(store)) {
    const name = `observations/${receipt.planId}.json`;
    const previous = store.has(name) ? store.read<Observation>(name) : null;
    if (previous && previous.outcome !== "uncertain") continue;
    const outcome = matches(receipt.proposedHashes)
      ? "installed"
      : matches(receipt.beforeHashes)
        ? "not_installed"
        : "uncertain";
    const observation: Observation = {
      planId: receipt.planId,
      observedAt: new Date().toISOString(),
      observedDigest: hash(hashes),
      outcome,
    };
    if (
      previous?.outcome !== outcome ||
      previous.observedDigest !== observation.observedDigest
    )
      store.write(name, observation);
    if (outcome === "uncertain") certain = false;
  }
  return certain;
}
