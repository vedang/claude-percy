import { expect, test } from 'claude-code/testing';

test('installed engine accepts a replacement compaction message list', async ($) => {
  const result = await $.session.compact({ trigger: 'manual', messages: [
    { role: 'user', text: 'obsolete', toolUses: [] },
    { role: 'assistant', text: 'retain exact answer 713', toolUses: [] },
  ] });
  expect(result.messages).toEqual([{ role: 'assistant', text: 'retain exact answer 713', toolUses: [] }]);
});
