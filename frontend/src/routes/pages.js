import { authPages } from './auth.policy.js';
import { workspacePages as workspaceDeclarations } from './workspace.policy.js';

// Canonical route policies only; importing this registry never loads React views.
// Component bindings are owned by the lazy auth/workspace route groups.
export const pages = Object.freeze(Object.fromEntries([
  ...Object.entries(authPages).map(([id, route]) => [id, Object.freeze({ ...route, layout: 'auth' })]),
  ...Object.entries(workspaceDeclarations).map(([id, route]) => [id, Object.freeze({ ...route, layout: 'workspace' })]),
]));

export const simplePages = Object.keys(pages).filter(id=>pages[id].compact);
export const workspacePages = Object.keys(pages).filter(id=>pages[id].layout==='workspace');
export const activityPages = Object.keys(pages).filter(id=>pages[id].activity);
export const pagePaths = Object.freeze(Object.fromEntries(Object.entries(pages).filter(([,page])=>page.path).map(([id,page])=>[id,page.path])));
export const protectedPages = workspacePages.filter(id=>Boolean(pages[id].path));
export function canRenderWorkspace(page, selection, user) {
  return Boolean(selection && user && pages[page]?.layout==='workspace');
}
export function isActivityPage(page) { return pages[page]?.activity === true; }
export function preservesProofOnSessionChange(page) { return pages[page]?.preserveProofOnSessionChange === true; }
export function inspectsCandidates(page) { return pages[page]?.inspectCandidates === true; }

// Browser paths are resumable; flow paths exist only in the in-memory render location.
export const authRoutes = Object.entries(pages).filter(([,route]) => route.layout === 'auth');
export const workspaceRoutes = Object.entries(pages).filter(([,route]) => route.layout === 'workspace');
export const durableRoutes = Object.entries(pages).filter(([,route]) => route.path)
  .map(([id,route]) => ({ id, path: route.path, caseSensitive: true }));
export const aliases = Object.freeze([
  { id: 'account', path: '/account/data', caseSensitive: true },
  { id: 'authorized-apps', path: '/account/sign-in-methods', caseSensitive: true },
]);
export const routePath = id => pages[id]?.path ?? '/_flow/' + id;
