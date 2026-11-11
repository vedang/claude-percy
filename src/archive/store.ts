import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  existsSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, parse, resolve } from "node:path";
import { canonical, type Message, stable } from "../projection/index.ts";

export const hash = (value: unknown): string =>
  createHash("sha256").update(stable(value)).digest("hex");

function safe(path: string): void {
  let part = parse(resolve(path)).root;
  for (const name of resolve(path).slice(part.length).split("/")) {
    part = join(part, name);
    if (existsSync(part) && lstatSync(part).isSymbolicLink())
      throw new Error("symlink_state_path");
  }
}

export interface Source {
  id: string;
  uuid: string;
  message: Message;
  sha256: string;
}

export class Store {
  readonly root: string;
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
    this.scopeId = hash(scope).slice(0, 24);
    this.root = join(state, "claude-percy", this.scopeId);
    safe(this.root);
    mkdirSync(join(this.root, "sources"), { recursive: true, mode: 0o700 });
    mkdirSync(join(this.root, "receipts"), { mode: 0o700, recursive: true });
  }
  write(name: string, value: unknown): void {
    const path = join(this.root, name);
    safe(path);
    const temporary = `${path}.${randomUUID()}.tmp`;
    const fd = openSync(temporary, "wx", 0o600);
    try {
      writeFileSync(fd, JSON.stringify(value));
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(temporary, path);
    const dir = openSync(dirname(path), "r");
    try {
      fsyncSync(dir);
    } finally {
      closeSync(dir);
    }
  }
  read<T>(name: string): T {
    const path = join(this.root, name);
    safe(path);
    return JSON.parse(readFileSync(path, "utf8")) as T;
  }
  has(name: string): boolean {
    return existsSync(join(this.root, name));
  }
  sources(): Source[] {
    return readdirSync(join(this.root, "sources"))
      .filter((name) => name.endsWith(".json"))
      .map((name) => this.source(name.slice(0, -5)));
  }
  source(id: string): Source {
    if (!new RegExp(`^${this.scopeId}-[a-f0-9]{24}$`).test(id))
      throw new Error("cross_scope_or_invalid_id");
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
