import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline";

// A real long-lived parent gives helper calls one host PID. Competing tests
// start another parent instead of injecting fake liveness answers.
for await (const line of createInterface({ input: process.stdin })) {
  const result = spawnSync(
    process.execPath,
    ["--experimental-strip-types", "src/archive-cli.ts"],
    {
      input: line,
      encoding: "utf8",
      env: process.env,
    },
  );
  process.stdout.write(
    `${JSON.stringify({ status: result.status, stdout: result.stdout, stderr: result.stderr })}\n`,
  );
}
