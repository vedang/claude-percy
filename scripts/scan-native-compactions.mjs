import { createHash } from "node:crypto";
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

// Only aggregates leave .cache. Never emit paths, IDs, content or parse errors.
const cache = resolve(".cache/evaluation");
const corpusPath = resolve(cache, "native.json");
for (const path of [resolve(".cache"), cache, corpusPath]) {
  if (
    existsSync(path) &&
    (lstatSync(path).isSymbolicLink() ||
      (!lstatSync(path).isDirectory() && lstatSync(path).nlink !== 1))
  ) {
    console.error("Refusing unsafe evaluation cache path.");
    process.exit(1);
  }
}
if (existsSync(corpusPath) && !process.argv.includes("--refresh")) {
  console.log(
    JSON.stringify(
      JSON.parse(readFileSync(corpusPath, "utf8")).inventory,
      null,
      2,
    ),
  );
  process.exit(0);
}
const counts = {
  files: 0,
  rows: 0,
  invalidJson: 0,
  boundaries: 0,
  summaries: 0,
  manual: 0,
  auto: 0,
  extracted: 0,
};
const rejected = {};
const relations = {};
function relation(name, value) {
  const key = `${name}:${value}`;
  relations[key] = (relations[key] ?? 0) + 1;
}
const cases = [];
const hashes = [];
const digest = (text) => createHash("sha256").update(text).digest("hex");
function reject(reason) {
  rejected[reason] = (rejected[reason] ?? 0) + 1;
}
function chain(map, end, stop = null) {
  const rows = [];
  const seen = new Set();
  let id = end;
  while (id && id !== stop) {
    if (seen.has(id) || !map.has(id)) throw new Error("incomplete_chain");
    seen.add(id);
    const row = map.get(id);
    rows.unshift(row);
    // The previous native snapshot is the oldest available active context.
    if (row.isCompactSummary) break;
    id = row.parentUuid;
  }
  return rows;
}
function visible(row) {
  if (!["user", "assistant"].includes(row.message?.role)) return null;
  const blocks =
    typeof row.message.content === "string"
      ? [{ type: "text", text: row.message.content }]
      : row.message.content;
  if (!Array.isArray(blocks)) return null;
  const message = {
    role: row.message.role,
    text: "",
    toolUses: [],
    toolResults: [],
  };
  const texts = [];
  let supported =
    !row.isCompactSummary && !row.isMeta && !row.isVisibleInTranscriptOnly;
  for (const b of blocks) {
    if (b.type === "text" && typeof b.text === "string") texts.push(b.text);
    else if (
      b.type === "tool_use" &&
      typeof b.id === "string" &&
      typeof b.name === "string" &&
      b.input &&
      typeof b.input === "object"
    )
      message.toolUses.push({
        tool_use_id: b.id,
        tool: b.name,
        input: b.input,
      });
    else if (b.type === "tool_result" && typeof b.tool_use_id === "string") {
      const content =
        typeof b.content === "string"
          ? b.content
          : Array.isArray(b.content) &&
              b.content.every(
                (v) => v.type === "text" && typeof v.text === "string",
              )
            ? b.content.map((v) => v.text).join("\n")
            : null;
      if (content === null) supported = false;
      else
        message.toolResults.push({
          tool_use_id: b.tool_use_id,
          text: content,
          ...(b.is_error ? { isError: true } : {}),
        });
    } else supported = false; // Hidden reasoning and images never enter corpus.
  }
  message.text = texts.join("\n");
  return { message, supported };
}
function evidence(prefix) {
  const groups = { command: [], path: [], error: [] };
  for (let row = 0; row < prefix.length; row++) {
    const m = prefix[row].message;
    for (const u of m.toolUses) {
      if (typeof u.input.command === "string")
        groups.command.push({ row, value: u.input.command });
      for (const key of ["file_path", "path"])
        if (typeof u.input[key] === "string")
          groups.path.push({ row, value: u.input[key] });
    }
    for (const r of m.toolResults)
      if (r.isError)
        groups.error.push({
          row,
          value: r.text.split("\n").find((v) => v.trim()) ?? "",
        });
  }
  return Object.entries(groups).flatMap(([kind, values]) => {
    const seen = new Set();
    return values
      .filter(({ value }) => {
        if (!value.trim() || value.length > 256 || seen.has(value))
          return false;
        seen.add(value);
        return true;
      })
      .slice(0, 3)
      .map((v, i) => ({ ...v, id: `${kind}-${i}`, kind }));
  });
}
function extract(rows) {
  const map = new Map();
  for (let i = 0; i < rows.length; i++) {
    const b = rows[i];
    if (b.subtype === "compact_boundary") {
      counts.boundaries++;
      const trigger = b.compactMetadata?.trigger;
      if (trigger === "auto") counts.auto++;
      if (trigger === "manual") counts.manual++;
      const following = rows.slice(i + 1).find((r) => r.isCompactSummary);
      relation("nextSummaryParentNull", following?.parentUuid == null);
      relation(
        "nextSummaryParentLogical",
        following?.parentUuid === b.logicalParentUuid,
      );
      relation(
        "nextSummaryParentAnchor",
        following?.parentUuid ===
          b.compactMetadata?.preservedSegment?.anchorUuid,
      );
      relation(
        "nextSummaryParentType",
        rows.find((r) => r.uuid === following?.parentUuid)?.type ?? "missing",
      );
      relation(
        "nextSummaryBeforeNextBoundary",
        !!following &&
          rows.indexOf(following) <
            rows.findIndex((r, j) => j > i && r.subtype === "compact_boundary"),
      );
      try {
        if (!["auto", "manual"].includes(trigger))
          throw new Error("unknown_trigger");
        const nextBoundary = rows.findIndex(
          (r, j) => j > i && r.subtype === "compact_boundary",
        );
        const after = rows.slice(
          i + 1,
          nextBoundary < 0 ? undefined : nextBoundary,
        );
        const summary = after.find((r) => r.isCompactSummary);
        if (!summary) throw new Error("missing_summary");
        const afterMap = new Map(after.map((r) => [r.uuid, r]));
        let parent = summary.parentUuid;
        const visited = new Set();
        while (
          parent &&
          parent !== b.uuid &&
          afterMap.has(parent) &&
          !visited.has(parent)
        ) {
          visited.add(parent);
          parent = afterMap.get(parent).parentUuid;
        }
        if (parent !== b.uuid)
          throw new Error("summary_not_boundary_descendant");
        if (!b.logicalParentUuid) throw new Error("missing_logical_parent");
        const beforeRows = chain(map, b.logicalParentUuid);
        const prefix = beforeRows.map(visible).filter(Boolean);
        if (!prefix.length || prefix.length > 4096)
          throw new Error("prefix_size_unsupported");
        const segment = b.compactMetadata?.preservedSegment;
        const preserved = b.compactMetadata?.preservedMessages;
        let tail = [];
        if (segment && Object.keys(segment).length) {
          const tailRows = chain(map, segment.tailUuid);
          const head = tailRows.findIndex((r) => r.uuid === segment.headUuid);
          if (head < 0) throw new Error("preserved_segment_incomplete");
          tail = tailRows
            .slice(head)
            .map(visible)
            .filter(Boolean)
            .map((r) => r.message);
        } else if (
          preserved &&
          (Array.isArray(preserved)
            ? preserved.length
            : Object.keys(preserved).length)
        )
          throw new Error("unknown_preserved_shape");
        const nativeSummary = visible(summary);
        if (!nativeSummary) throw new Error("unsupported_summary");
        const continuation = rows
          .slice(
            rows.indexOf(summary) + 1,
            nextBoundary < 0 ? undefined : nextBoundary,
          )
          .find(
            (r) =>
              r.type === "user" &&
              !r.isCompactSummary &&
              typeof r.message?.content === "string" &&
              !r.isMeta &&
              !r.isVisibleInTranscriptOnly,
          );
        if (!continuation) throw new Error("missing_continuation");
        const sample = evidence(prefix);
        if (!sample.length) throw new Error("no_sampled_details");
        cases.push({
          id: `native-${cases.length + 1}`,
          origin: "recorded",
          trigger,
          version: b.version ?? "unknown",
          prefix,
          native: [nativeSummary.message, ...tail],
          task: continuation.message.content,
          evidence: sample,
          plans: [{ mode: "eligible-trims" }],
          preTokens: b.compactMetadata.preTokens ?? null,
          postTokens: b.compactMetadata.postTokens ?? null,
          sourceHash: digest(
            JSON.stringify(beforeRows) +
              JSON.stringify(summary) +
              JSON.stringify(b.compactMetadata),
          ),
        });
        counts.extracted++;
      } catch (error) {
        reject(error.message);
      }
    }
    if (b.isCompactSummary) counts.summaries++;
    if (b.uuid) map.set(b.uuid, b);
  }
}
function scan(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true }).sort(
    (a, b) => a.name.localeCompare(b.name),
  )) {
    if (entry.isSymbolicLink()) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) scan(path);
    else if (entry.isFile() && entry.name.endsWith(".jsonl")) {
      counts.files++;
      const content = readFileSync(path, "utf8");
      hashes.push(digest(content));
      const rows = [];
      for (const line of content.split("\n")) {
        if (!line.trim()) continue;
        try {
          rows.push(JSON.parse(line));
          counts.rows++;
        } catch {
          counts.invalidJson++;
        }
      }
      extract(rows);
    }
  }
}
try {
  const projects = join(homedir(), ".claude", "projects");
  if (existsSync(projects)) scan(projects);
  else reject("projects_directory_absent");
  const inventory = {
    counts,
    rejected,
    relations,
    corpusHash: digest(hashes.join("\n")),
  };
  mkdirSync(resolve(".cache/evaluation"), { recursive: true, mode: 0o700 });
  chmodSync(cache, 0o700);
  writeFileSync(corpusPath, JSON.stringify({ schema: 1, inventory, cases }), {
    mode: 0o600,
  });
  console.log(JSON.stringify(inventory, null, 2));
} catch {
  console.error("Native scan failed; no transcript content emitted.");
  process.exitCode = 1;
}
