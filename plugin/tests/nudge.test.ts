import { expect, test } from "claude-code/testing";

test("installed prompt middleware attaches a size nudge with free summary usage and preserves user input", async ($, on) => {
  const usageArgs: unknown[] = [];
  let nativePrompts = 0;
  on("session.usage", (_$, e) => {
    usageArgs.push(e);
    return { value: { context: { window: 200000, tokens: 140000 } } };
  });
  on("prompt.submit", (_$, e) => {
    nativePrompts++;
    return { text: e.text, context: e.context };
  });
  const prompt = {
    text: "Continue the current task",
    context: ["Existing context"],
    wait: false,
    origin: { kind: "composer" },
  };
  const first = await $.prompt.submit(prompt);
  expect(first.text).toBe(prompt.text);
  expect(first.context[0]).toBe("Existing context");
  expect(first.context[1]).toContain("percy_index");
  expect(usageArgs[0].breakdown).toBe("summary");
  const second = await $.prompt.submit(prompt);
  expect(second.context).toEqual(["Existing context"]);
  expect(nativePrompts).toBe(2);
});
