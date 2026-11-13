import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

// Scanner-boundary owner: a transcript's summary can descend via an attachment,
// and its preserved segment is NOT the whole old prefix. Hidden text must not
// enter the extracted corpus. These are synthetic protocol rows, not a native
// benchmark result or a mock summarizer.
test("scanner follows recorded boundary linkage and preserved segments without emitting text", () => {
  mkdirSync(".cache/tests", { recursive: true });
  const root = mkdtempSync(resolve(".cache/tests/native-scan-"));
  const project = resolve(root, ".claude/projects/fixture");
  mkdirSync(project, { recursive: true });
  const rows = [
    {
      uuid: "u",
      parentUuid: null,
      message: { role: "user", content: "PRIVATE_SYNTHETIC_GOAL" },
    },
    {
      uuid: "c",
      parentUuid: "u",
      message: {
        role: "assistant",
        content: [
          {
            type: "tool_use",
            id: "call",
            name: "Bash",
            input: { command: "echo fixture-only" },
          },
        ],
      },
    },
    {
      uuid: "r",
      parentUuid: "c",
      message: {
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: "call",
            content: "PRIVATE_SYNTHETIC_OUTPUT",
          },
        ],
      },
    },
    {
      uuid: "h",
      parentUuid: "r",
      message: {
        role: "assistant",
        content: [
          { type: "thinking", thinking: "HIDDEN_SYNTHETIC_REASONING" },
          { type: "text", text: "Visible reply" },
        ],
      },
    },
    {
      uuid: "b",
      parentUuid: null,
      logicalParentUuid: "h",
      subtype: "compact_boundary",
      compactMetadata: {
        trigger: "auto",
        preservedSegment: { headUuid: "c", tailUuid: "r", anchorUuid: "a" },
      },
    },
    { uuid: "a", parentUuid: "b", type: "attachment" },
    {
      uuid: "s",
      parentUuid: "a",
      isCompactSummary: true,
      message: {
        role: "user",
        content: "Recorded synthetic summary shape, not a measured baseline.",
      },
    },
    {
      uuid: "n",
      parentUuid: "s",
      type: "user",
      message: { role: "user", content: "PRIVATE_SYNTHETIC_CONTINUATION" },
    },
  ];
  writeFileSync(
    resolve(project, "fixture.jsonl"),
    rows.map((r) => JSON.stringify(r)).join("\n"),
  );
  try {
    const run = spawnSync(
      process.execPath,
      [resolve("scripts/scan-native-compactions.mjs")],
      { cwd: root, env: { ...process.env, HOME: root }, encoding: "utf8" },
    );
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).not.toContain("PRIVATE_SYNTHETIC");
    const text = readFileSync(
      resolve(root, ".cache/evaluation/native.json"),
      "utf8",
    );
    expect(text).not.toContain("HIDDEN_SYNTHETIC_REASONING");
    const corpus = JSON.parse(text);
    expect(corpus.inventory.counts.extracted).toBe(1);
    expect(corpus.cases[0].prefix).toHaveLength(4);
    expect(corpus.cases[0].prefix[3].supported).toBe(false);
    expect(corpus.cases[0].native).toHaveLength(3);
    expect(corpus.cases[0].task).toBe("PRIVATE_SYNTHETIC_CONTINUATION");
    expect(corpus.cases[0].evidence).toEqual([
      { row: 1, value: "echo fixture-only", id: "command-0", kind: "command" },
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
