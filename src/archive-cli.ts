import { execute } from "./archive/manual.ts";

try {
  let input = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) {
    input += chunk;
    if (Buffer.byteLength(input) > 4 * 1024 * 1024)
      throw new Error("input_too_large");
  }
  const result = JSON.stringify(execute(JSON.parse(input)));
  if (Buffer.byteLength(result) > 12000) throw new Error("output_too_large");
  process.stdout.write(`${result}\n`);
} catch (error) {
  const reason = error instanceof Error ? error.message : "archive_error";
  // Never echo input, raw filesystem errors, or transcript text on failure.
  const code = /^[a-z_]+$/.test(reason) ? reason : "archive_io_error";
  process.stdout.write(
    `${JSON.stringify({ ok: false, code, ...(code === "evidence_expired" ? { message: "archived evidence expired after 30 days" } : {}) })}\n`,
  );
  process.exitCode = 1;
}
