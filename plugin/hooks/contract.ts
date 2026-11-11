// Narrow integration contract from the public declarations recorded in
// docs/research/verification.md. These are NOT installed-build declarations.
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
interface Events {
  "prompt.submit": {
    text: string;
    origin: { kind: string };
    context?: readonly string[];
    turnId?: string;
    wait: boolean;
    [key: string]: unknown;
  };
  "session.start": Record<string, unknown>;
  "session.end": { reason: string; sessionId: string; resume: { id: string } };
  "classic.SessionStart": {
    source: "startup" | "resume" | "clear" | "compact" | "fork";
    agent_id?: string;
  };
  "turn.complete": { agentId?: string; [key: string]: unknown };
  "session.append": {
    uuid: string;
    door: string;
    agentId?: string;
    message: Record<string, unknown>;
  };
  "session.compact": { trigger: string; agentId?: string; messages: Message[] };
  "tool.call": { tool: string; agentId?: string; [key: string]: unknown };
  "command.run": { command: string; args: string };
}
export interface Host {
  plugin: { root: string };
  session: {
    id(): Promise<string>;
    cwd(): Promise<string>;
    messages(): Promise<Message[]>;
    usage(args?: { breakdown: "summary" }): Promise<{
      context?: {
        window?: number;
        tokens?: number;
        breakdown?: { rawMaxTokens?: number; autoCompactThreshold?: number };
      } | null;
    }>;
    compact(args: {
      instructions: string;
    }): Promise<{ messages?: readonly Message[]; skip?: string }>;
  };
  process: {
    run(
      argv: string[],
      init: { stdin: string; timeoutMs: number },
    ): Promise<{
      exitCode: number;
      stdout: string;
      stderr: string;
      truncated?: boolean;
    }>;
  };
  ui: { toast(text: string): Promise<unknown> };
  command: {
    register(spec: { name: string; description: string }): Promise<unknown>;
  };
  tool: {
    register(spec: {
      name: string;
      description: string;
      inputSchema: object;
    }): Promise<unknown>;
  };
}
type Handler<K extends keyof Events> = (
  $: Host,
  e: Events[K],
  next: (e: Events[K]) => Promise<unknown>,
) => Promise<unknown>;
export interface On {
  <K extends keyof Events>(
    event: K,
    handler: Handler<K>,
  ): { catch(handler: Handler<K>): void };
  <K extends keyof Events>(
    event: K,
    match: Partial<Events[K]>,
    handler: Handler<K>,
  ): { catch(handler: Handler<K>): void };
}
