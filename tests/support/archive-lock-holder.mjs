import { writeSync } from "node:fs";
import { Store } from "../../src/archive/store.ts";

const store = new Store(JSON.parse(process.argv[2]));
store.transaction(() => {
  if (process.argv[3] !== "transaction-only") store.claim();
  writeSync(1, "locked\n");
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);
});
