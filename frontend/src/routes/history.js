// Only stable, non-secret pages are addressable. Proof and mutation states
// remain in memory, never in history.state or a generated query/fragment.
export const pagePaths = Object.freeze({
  login: '/sign-in', register: '/sign-up', forgot: '/forgot-password', continue: '/continue',
  account: '/account', profile: '/account/profile', sessions: '/account/sessions',
  'sign-in-methods': '/account/sign-in-methods', 'mfa-settings': '/account/security',
  'account-data': '/account/data', workspaces: '/workspaces',
});
export const protectedPages = Object.freeze(['account','profile','sessions','sign-in-methods','mfa-settings','account-data','workspaces']);
export function readPage() {
  return Object.keys(pagePaths).find(page => pagePaths[page] === location.pathname) || null;
}
export function writePage(page, replace = false) {
  const path = pagePaths[page] || '/';
  if (location.pathname === path && !location.search && !location.hash) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', path);
}
