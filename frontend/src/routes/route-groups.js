// The primary application-level route chunk boundaries. This module is safe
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

// Selective exceptions for rarely used, heavier workspace screens.
// Shared by route preparation and the artifact report; not a second router.
export const deferredViews = Object.freeze({
    mfaEnrollment: {
        entry: 'src/views/security/MFAEnrollment/index.js',
        component: () => import('../views/security/MFAEnrollment/index.js'),
    },
    mfaManagement: {
        entry: 'src/views/security/MFAManagement/index.js',
        component: () => import('../views/security/MFAManagement/index.js'),
    },
});
