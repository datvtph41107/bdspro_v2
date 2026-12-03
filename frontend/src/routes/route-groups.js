// The only application-level route chunk boundaries. This module is safe
// to import from bootstrap and the Node artifact report (no JSX imports).
export const routeGroups = Object.freeze({
    auth: {
        entry: 'src/routes/auth.routes.jsx',
        component: () => import('./auth.routes.jsx'),
    },
    workspace: {
        entry: 'src/routes/workspace.routes.jsx',
        component: () => import('./workspace.routes.jsx'),
    },
});
