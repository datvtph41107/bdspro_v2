import { lazyFeature } from './lazy-feature.js';
import { pages } from './pages.js';

export const AuthShell = lazyFeature(() => import('./AuthShell.jsx'));
export const WorkspaceShell = lazyFeature(() => import('./WorkspaceShell.jsx'));
export const SessionExpiredDialog = lazyFeature(() => import('../views/security/components/SessionExpiredDialog/index.js'));
export const flowFeatures = Object.freeze({
  login: lazyFeature(() => import('../app/flows/LoginFlow.jsx')),
  recovery: lazyFeature(() => import('../app/flows/RecoveryFlow.jsx')),
  email: lazyFeature(() => import('../app/flows/EmailFlow.jsx')),
  google: lazyFeature(() => import('../app/flows/GoogleFlow.jsx')),
});
const screens = new WeakMap();

export function screenFeature(route) {
  if (!screens.has(route)) screens.set(route, lazyFeature(route.component));
  return screens.get(route);
}
export function prepareRoute(page) {
  const route = pages[page];
  if (!route) return;
  const shell = route.layout === 'workspace' ? WorkspaceShell : AuthShell;
  void shell.load().catch(() => {});
  void screenFeature(route).load().catch(() => {});
  if (route.flow) void flowFeatures[route.flow].load().catch(() => {});
}
export function prepareInitialRoute(page) {
  prepareRoute(pages[page]?.access === 'session' ? 'loading' : page);
}
