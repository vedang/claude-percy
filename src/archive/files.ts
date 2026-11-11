import { randomUUID } from "node:crypto";
import {
  chmodSync,
  closeSync,
  existsSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, parse, resolve, sep } from "node:path";

function safe(path: string): void {
  let part = parse(resolve(path)).root;
  for (const name of resolve(path).slice(part.length).split(sep)) {
    part = join(part, name);
    try {
      if (lstatSync(part).isSymbolicLink())
        throw new Error("symlink_state_path");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
}

function privateOwned(path: string): void {
  safe(path);
  const stat = lstatSync(path);
  if (typeof process.getuid !== "function" || stat.uid !== process.getuid())
    throw new Error("foreign_state_owner");
  if (!stat.isDirectory() && (!stat.isFile() || stat.nlink !== 1))
    throw new Error("unsafe_state_file");
  const mode = stat.isDirectory() ? 0o700 : 0o600;
  if ((stat.mode & 0o777) !== mode) chmodSync(path, mode);
}

function syncDirectory(path: string): void {
  const fd = openSync(path, "r");
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

export function privateDirectory(path: string): void {
  safe(path);
  const firstCreated = mkdirSync(path, { recursive: true, mode: 0o700 });
  privateOwned(path);
  // A durable file also needs its newly created parent chain to survive.
  // Existing directories incur no flush on the ordinary helper path.
  if (firstCreated) {
    const parent = dirname(resolve(firstCreated));
    for (let current = resolve(path); ; current = dirname(current)) {
      syncDirectory(current);
      if (current === parent) break;
    }
  }
}

// The same private, bounded filesystem operations serve a current scope and
// inactive scopes visited by retention. Callers never provide filesystem paths.
export class ArchiveFiles {
  readonly root: string;
  constructor(root: string) {
    this.root = root;
    privateOwned(root);
  }
  private path(name: string): string {
    const path = resolve(this.root, name);
    if (!path.startsWith(`${resolve(this.root)}${sep}`))
      throw new Error("out_of_archive_path");
    safe(path);
    return path;
  }
  write(name: string, value: unknown): void {
    const path = this.path(name);
    if (existsSync(path)) privateOwned(path);
    const temporary = `${path}.${randomUUID()}.tmp`;
    const fd = openSync(temporary, "wx", 0o600);
    try {
      writeFileSync(fd, JSON.stringify(value));
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(temporary, path);
    syncDirectory(dirname(path));
  }
  read<T>(name: string): T {
    const path = this.path(name);
    privateOwned(path);
    return JSON.parse(readFileSync(path, "utf8")) as T;
  }
  has(name: string): boolean {
    return existsSync(this.path(name));
  }
  names(directory: string): string[] {
    const path = this.path(directory);
    privateOwned(path);
    return readdirSync(path).filter((name) => name.endsWith(".json"));
  }
  validateTree(): void {
    const visit = (path: string) => {
      privateOwned(path);
      if (lstatSync(path).isDirectory())
        for (const name of readdirSync(path)) visit(join(path, name));
    };
    visit(this.root);
  }
  remove(name: string): void {
    const path = this.path(name);
    privateOwned(path);
    if (lstatSync(path).isDirectory()) {
      for (const child of readdirSync(path)) this.remove(join(name, child));
      rmdirSync(path);
    } else unlinkSync(path);
  }
}
