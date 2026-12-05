import { lazyFeature } from '../app/lazy-feature.js';
import { RouteAccess, RouteCollection } from '../config/route.constants.js';
import { pages, routeCollection } from './pages.js';
import { routePublic, routePrivate } from '../config/routes.config.js';
import { providerForPage } from '../app/authentication/providers.js';

// One named module per lazy entry. Rendering, preloading and the build
// report share the same import promise and source entry.
export const publicRouteModule = Object.freeze({
    entry: 'src/routes/PublicRoutes.tsx',
    bindingsEntry: 'src/routes/public.routes.ts',
    ...lazyFeature(() => import('./PublicRoutes.tsx')),
});
export const privateRouteModule = Object.freeze({
    entry: 'src/routes/PrivateRoutes.tsx',
    bindingsEntry: 'src/routes/private.routes.ts',
    ...lazyFeature(() => import('./PrivateRoutes.tsx')),
});
export const mfaEnrollmentModule = Object.freeze({
    entry: 'src/views/security/MFAEnrollment/index.js',
    ...lazyFeature(() => import('../views/security/MFAEnrollment/index.js')),
});
export const mfaManagementModule = Object.freeze({
    entry: 'src/views/security/MFAManagement/index.js',
    ...lazyFeature(() => import('../views/security/MFAManagement/index.js')),
});

export function routeModuleForPage(page) {
    return routeCollection(pages[page]) === RouteCollection.Private ? privateRouteModule : publicRouteModule;
}

export function deferredModuleForPage(page) {
    switch (page) {
        case routePrivate.mfaEnrollment.id:
            return mfaEnrollmentModule;
        case routePrivate.mfaRegenerate.id:
        case routePrivate.mfaDisable.id:
            return mfaManagementModule;
        default:
            return null;
    }
}

export function prepareRoute(page) {
    if (!Object.hasOwn(pages, page)) return;
    void routeModuleForPage(page).load().catch(() => {});
    const provider = providerForPage(page);
    if (provider) void provider.load().catch(() => {});
    const deferred = deferredModuleForPage(page);
    if (deferred) void deferred.load().catch(() => {});
}

export function prepareInitialRoute(page) {
    prepareRoute(pages[page]?.access === RouteAccess.Session ? routePublic.loading.id : page);
}
