import { cpSync, mkdirSync, rmSync } from "node:fs";

// Staging must not leave obsolete helpers available in a loaded plugin.
rmSync("plugin/helper", { recursive: true, force: true });
mkdirSync("plugin/helper", { recursive: true });
for (const name of ["native-cli.js", "archive"]) {
  cpSync(`dist/${name}`, `plugin/helper/${name}`, { recursive: true });
}
