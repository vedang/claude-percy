export interface Message {
  role: "user" | "assistant";
  text: string;
  toolUses: {
    tool_use_id: string;
    tool: string;
    input: Record<string, unknown>;
  }[];
  toolResults?: { tool_use_id: string; text: string; isError?: boolean }[];
  handle?: string;
}

// Outcome summaries on assistant tool uses change while a call settles. The
// corresponding user result carries the actual provider-visible evidence.
export function canonical(message: Message): Message {
  return {
    role: message.role,
    text: message.text,
    toolUses: message.toolUses.map(({ tool_use_id, tool, input }) => ({
      tool_use_id,
      tool,
      input,
    })),
    toolResults: (message.toolResults ?? []).map(
      ({ tool_use_id, text, isError }) => ({
        tool_use_id,
        text,
        ...(isError ? { isError: true } : {}),
      }),
    ),
  };
}

export function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value !== null && typeof value === "object")
    return `{${Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`)
      .join(",")}}`;
  return JSON.stringify(value);
}

function planningTool(name: string): boolean {
  return (
    name === "mcp__percy__percy_index" || name === "mcp__percy__percy_plan"
  );
}

export function protectedMessage(message: Message): boolean {
  return (
    (message.role === "user" &&
      (!message.toolResults?.length || message.text !== "")) ||
    message.text.startsWith("[Percy note ")
  );
}

export function recentBoundary(messages: Message[], window?: number): number {
  const budget = Math.min(20000, (window && window > 0 ? window : 80000) / 4);
  let tokens = 0;
  let boundary = messages.length;
  while (boundary > 0 && tokens < budget) {
    boundary--;
    tokens += Math.ceil(stable(canonical(messages[boundary])).length / 4);
  }
  return boundary;
}

export function suffixAllowed(base: Message[], current: Message[]): boolean {
  if (
    current.length < base.length ||
    base.some((m, i) => stable(canonical(m)) !== stable(canonical(current[i])))
  )
    return false;
  const calls = new Set(
    base.flatMap((m) =>
      m.toolUses.filter((u) => planningTool(u.tool)).map((u) => u.tool_use_id),
    ),
  );
  return current.slice(base.length).every((m) => {
    if (m.role === "assistant") {
      if (
        m.toolUses.some((u) => !planningTool(u.tool)) ||
        m.toolResults?.length
      )
        return false;
      m.toolUses.forEach((u) => {
        calls.add(u.tool_use_id);
      });
      return true;
    }
    return (
      m.text === "" &&
      !!m.toolResults?.length &&
      m.toolResults.every((r) => calls.has(r.tool_use_id))
    );
  });
}

export function rangeErrors(
  messages: Message[],
  from: number,
  to: number,
  note: string,
  boundary: number,
  eligible: boolean[],
): string[] {
  const errors: string[] = [];
  if (from < 0 || to < from || to >= messages.length) return ["unknown_range"];
  if (to >= boundary) errors.push("recent");
  if (eligible.slice(from, to + 1).some((v) => !v))
    errors.push("unsupported_or_protected");
  const span = messages.slice(from, to + 1);
  const uses = span.flatMap((m) => m.toolUses.map((u) => u.tool_use_id));
  const results = span.flatMap((m) =>
    (m.toolResults ?? []).map((r) => r.tool_use_id),
  );
  if (
    new Set(uses).size !== uses.length ||
    new Set(results).size !== results.length ||
    uses.some((id) => !results.includes(id)) ||
    results.some((id) => !uses.includes(id))
  )
    errors.push("split_tool_cycle");
  if (typeof note !== "string" || !note.trim() || note.length > 4000)
    errors.push("invalid_note");
  // One collapse cannot erase most older history in a single proposal.
  const size = span.reduce((n, m) => n + stable(canonical(m)).length, 0);
  const older = messages
    .slice(0, boundary)
    .filter((_, i) => eligible[i])
    .reduce((n, m) => n + stable(canonical(m)).length, 0);
  const singleCycle = uses.length === 1 && span.length === 2;
  if (size > older / 2 && from !== to && !singleCycle)
    errors.push("range_too_large");
  if (Math.ceil(size / 4) > 20000 && from !== to && !singleCycle)
    errors.push("collapse_over_20000_tokens");
  return errors;
}
