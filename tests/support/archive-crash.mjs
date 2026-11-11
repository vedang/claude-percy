import fs, { readFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { execute } from "../../src/archive/manual.ts";
import { Store } from "../../src/archive/store.ts";

// Interrupt after a real durable boundary, without a production crash hook.
const [boundary] = process.argv.slice(2);
// Also interrupt a flushed temporary file before its atomic rename. All I/O
// still reaches the filesystem; this fixture never supplies a fake write result.
if (boundary.endsWith(":temporary")) {
  const prefix = boundary.slice(0, -":temporary".length);
  const open = fs.openSync;
  const flush = fs.fsyncSync;
  const paths = new Map();
  fs.openSync = (...args) => {
    const fd = open(...args);
    paths.set(fd, String(args[0]));
    return fd;
  };
  fs.fsyncSync = (fd) => {
    flush(fd);
    const path = paths.get(fd) ?? "";
    if (path.includes(`/${prefix}`) && path.endsWith(".tmp"))
      process.kill(process.pid, "SIGKILL");
  };
  syncBuiltinESMExports();
}
const write = Store.prototype.write;
Store.prototype.write = function (name, value) {
  write.call(this, name, value);
  if (
    boundary === "consumed"
      ? name === "pending.json" && value.consumed === true
      : name.startsWith(boundary)
  )
    process.kill(process.pid, "SIGKILL");
};
process.stdout.write(
  JSON.stringify(execute(JSON.parse(readFileSync(0, "utf8")))),
);
