import { lazyFeature } from '../app/lazy-feature.js';
import { RouteAccess, RouteCollection } from '../config/route.constants.js';
import { pages, routeCollection } from './pages.js';
import { routePublic } from '../config/routes.config.js';
import { deferredModuleForPage } from './deferredViews.js';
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
export function routeModuleForPage(page) {
    return routeCollection(pages[page]) === RouteCollection.Private ? privateRouteModule : publicRouteModule;
}

// Runtime and build diagnostics must describe the same route dependencies.
// Only start the requested collection, provider and explicitly deferred view.
export function routeModulesForPage(page) {
    if (!Object.hasOwn(pages, page)) return [];
    const modules = [routeModuleForPage(page)];
    const provider = providerForPage(page);
    if (provider) modules.push(provider);
    const deferred = deferredModuleForPage(page);
    if (deferred) modules.push(deferred);
    return modules;
}

export function prepareRoute(page) {
    for (const module of routeModulesForPage(page)) {
        // The same rejected Promise will reach React's error boundary if rendered.
        void module.load().catch(() => {});
    }
}

export function prepareInitialRoute(page) {
    prepareRoute(pages[page]?.access === RouteAccess.Session ? routePublic.loading.id : page);
}
