import { cpSync, mkdirSync } from "node:fs";

// The Node helper is a separate process, not imported into the mod sandbox.
mkdirSync("plugin/helper", { recursive: true });
for (const name of ["archive-cli.js", "archive", "projection"]) {
  cpSync(`dist/${name}`, `plugin/helper/${name}`, { recursive: true });
}
