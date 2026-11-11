import { randomUUID } from "node:crypto";
import {
  closeSync,
  existsSync,
  fsyncSync,
  linkSync,
  lstatSync,
  openSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

export function alive(pid: number): boolean {
  if (!Number.isSafeInteger(pid) || pid < 1)
    throw new Error("recovery_required");
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== "ESRCH";
  }
}

function syncDirectory(path: string): void {
  const fd = openSync(path, "r");
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

interface Owner {
  pid: number;
  nonce: string;
}
function inspect(path: string): Owner {
  try {
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.uid !== process.getuid?.())
      throw new Error("unsafe_lock");
    const value = JSON.parse(readFileSync(path, "utf8"));
    if (!Number.isSafeInteger(value.pid) || typeof value.nonce !== "string")
      throw new Error("invalid_lock");
    return value;
  } catch {
    throw new Error("recovery_required");
  }
}

function take(path: string): () => void {
  const owner: Owner = { pid: process.pid, nonce: randomUUID() };
  const temporary = `${path}.${owner.nonce}.tmp`;
  const fd = openSync(temporary, "wx", 0o600);
  try {
    writeFileSync(fd, JSON.stringify(owner));
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  try {
    linkSync(temporary, path);
  } finally {
    unlinkSync(temporary);
  }
  syncDirectory(dirname(path));
  return () => {
    if (existsSync(path) && inspect(path).nonce === owner.nonce) {
      unlinkSync(path);
      syncDirectory(dirname(path));
    }
  };
}

export function transaction<T>(root: string, action: () => T): T {
  const path = join(root, "writer.lock");
  const recovery = join(root, "recovery.lock");
  if (existsSync(recovery)) throw new Error("recovery_required");
  let release: () => void;
  try {
    release = take(path);
    // A reclaimer can start between the first check and the atomic link.
    if (existsSync(recovery)) {
      release();
      throw new Error("transaction_busy");
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    let releaseRecovery: () => void;
    try {
      releaseRecovery = take(recovery);
    } catch {
      throw new Error("recovery_required");
    }
    try {
      if (existsSync(path)) {
        if (alive(inspect(path).pid)) throw new Error("transaction_busy");
        unlinkSync(path);
        syncDirectory(root);
      }
      release = take(path);
    } finally {
      releaseRecovery();
    }
  }
  try {
    return action();
  } finally {
    release();
  }
}
