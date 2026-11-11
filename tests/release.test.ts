import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("prints the scaffold release version without mutating package metadata", () => {
  const before = readFileSync("package.json", "utf8");
  const result = execFileSync(
    process.execPath,
    ["scripts/release.mjs", "version"],
    { encoding: "utf8" },
  );
  expect(result.trim()).toMatch(/^0\.1\.\d+(?:-unknown)?$/);
  expect(readFileSync("package.json", "utf8")).toBe(before);
});

it("rejects unknown release commands without performing a release", () => {
  const result = spawnSync(
    process.execPath,
    ["scripts/release.mjs", "not-a-command"],
    {
      encoding: "utf8",
    },
  );
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(
    "Usage: release.mjs version|build-version|major|minor",
  );
  expect(result.stdout).toBe("");
});
