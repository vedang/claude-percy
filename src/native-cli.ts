import { executeNative, REPLY_BYTES, type Request } from "./archive/native.ts";

let hook = false;
try {
  let input = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) {
    input += chunk;
    if (Buffer.byteLength(input) > 65536) throw new Error("input_too_large");
  }
  const data = JSON.parse(input);
  hook = typeof data.hook_event_name === "string";
  let request: Request = data;
  if (hook) {
    if (!["PreCompact", "SessionStart"].includes(data.hook_event_name))
      throw new Error("unsupported_hook");
    request = {
      schema: 1,
      scope: { sessionId: data.session_id, project: data.cwd },
      command: data.hook_event_name === "PreCompact" ? "capture" : "status",
      transcriptPath: data.transcript_path,
    };
  }
  const result = executeNative(request) as { locator?: string | null };
  if (hook) {
    if (result.locator)
      process.stdout.write(
        `${data.hook_event_name === "PreCompact" ? "Keep this short archive locator in the summary. " : ""}${result.locator}\n`,
      );
  } else {
    const output = JSON.stringify(result);
    if (Buffer.byteLength(output) > REPLY_BYTES)
      throw new Error("output_too_large");
    process.stdout.write(`${output}\n`);
  }
} catch (error) {
  const reason = error instanceof Error ? error.message : "archive_error";
  const code = /^[a-z_]+$/.test(reason) ? reason : "archive_io_error";
  if (hook) {
    // Archive failure must not prevent the host from saving its native summary.
    process.stderr.write(
      `Percy archive unavailable (${code}); native compaction remains enabled.\n`,
    );
  } else {
    process.stdout.write(`${JSON.stringify({ ok: false, code })}\n`);
    process.exitCode = 1;
  }
}
