import { pagePaths, protectedPages } from './pages.js';
export { protectedPages };
// Only registered, stable routes are addressable; never serialize proof state.
export function readPage() {
  if (location.pathname==='/account/data') return 'account';
  if (location.pathname==='/account/sign-in-methods') return 'authorized-apps';
  return Object.keys(pagePaths).find(page => pagePaths[page] === location.pathname) || null;
}
export function writePage(page, replace = false) {
  const path = pagePaths[page] || '/';
  if (location.pathname === path && !location.search && !location.hash) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', path);
}
