import { writeSync } from "node:fs";
import { transaction } from "../../src/archive/lock.ts";

transaction(process.argv[2], () => {
  writeSync(1, "locked\n");
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);
});
