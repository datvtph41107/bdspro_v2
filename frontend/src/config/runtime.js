// Developer-only diagnostics: a production bundle on loopback is still production.
export const localMailbox = import.meta.env.DEV && location.protocol === 'http:' &&
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
export const localMailboxURL = 'http://localhost:8025';
