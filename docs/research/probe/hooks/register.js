export function register(on) {
  on('session.compact', async ($, e) => ({ messages: e.messages.slice(1) }));
}
