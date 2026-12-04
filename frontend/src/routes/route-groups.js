import { RouteCollection, DeferredView } from '../config/route.constants.js';

// The primary application-level route chunk boundaries. This module is safe
// to import from bootstrap and the Node artifact report (no JSX imports).
export const routeGroups = Object.freeze({
    [RouteCollection.Public]: {
        entry: 'src/routes/public.routes.jsx',
        component: () => import('./public.routes.jsx'),
    },
    [RouteCollection.Private]: {
        entry: 'src/routes/private.routes.jsx',
        component: () => import('./private.routes.jsx'),
    },
});

// Selective exceptions for rarely used, heavier workspace screens.
// Shared by route preparation and the artifact report; not a second router.
export const deferredViews = Object.freeze({
    [DeferredView.MFAEnrollment]: {
        entry: 'src/views/security/MFAEnrollment/index.js',
        component: () => import('../views/security/MFAEnrollment/index.js'),
    },
    [DeferredView.MFAManagement]: {
        entry: 'src/views/security/MFAManagement/index.js',
        component: () => import('../views/security/MFAManagement/index.js'),
    },
});
