// Narrow public mod contract. Not an export from the installed build.
interface Events {
  "session.start": Record<string, unknown>;
  "tool.call": { tool: string; agentId?: string; [key: string]: unknown };
}
export interface Host {
  plugin: { root: string };
  session: { id(): Promise<string>; cwd(): Promise<string> };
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
