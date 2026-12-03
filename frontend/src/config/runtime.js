export const localMailbox = location.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
export const localMailboxURL = 'http://localhost:8025';
