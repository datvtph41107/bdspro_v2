// Public entry remains separate from the authenticated route registry.
export const publicRoutes = [
  {
    id: 'public-profile',
    path: '/u/:username',
    entry: 'src/views/account/PublicProfile/index.js',
    component: () => import('../views/account/PublicProfile/index.js'),
  },
];
export function matchPublicRoute(pathname) {
  // One public path; keep the React Router dependency in the application chunk.
  const match = pathname.match(/^\/u\/([a-z0-9][a-z0-9_]{2,31})\/?$/i);
  return match ? { route: publicRoutes[0], username: match[1] } : null;
}
