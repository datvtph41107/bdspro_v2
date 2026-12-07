import { lazyFeature } from '../app/lazyFeature.ts';
import { RouteCollection } from '../config/route.constants.ts';
import { pages, routeCollection, routePublic } from '../config/routes.config.ts';
import { visiblePage } from './location.ts';
import { deferredModuleForPage } from './deferredViews.ts';
import { providerForPage } from '../app/authentication/providerModules.ts';
import { canWarmRoute } from './routePreload.ts';

// One named module per lazy entry. Rendering, preloading and the build
// report share the same import promise and source entry.
const publicRouteModule = Object.freeze({
    entry: 'src/routes/PublicRoutes.tsx',
    bindingsEntry: 'src/routes/public.routes.ts',
    ...lazyFeature(() => import('./PublicRoutes.tsx')),
});
const privateRouteModule = Object.freeze({
    entry: 'src/routes/PrivateRoutes.tsx',
    bindingsEntry: 'src/routes/private.routes.ts',
    ...lazyFeature(() => import('./PrivateRoutes.tsx')),
});
// Restoration is application presentation, not a member of PublicRoutes.
export const sessionRestorationModule = Object.freeze({
    entry: 'src/app/SessionRestoration.tsx',
    ...lazyFeature(() => import('../app/SessionRestoration.tsx')),
});

export function routeModuleForPage(page: string) {
    return routeCollection(pages[page]) === RouteCollection.Private ? privateRouteModule : publicRouteModule;
}

// Runtime and build diagnostics must describe the same route dependencies.
// Only start the requested collection, provider and explicitly deferred view.
type PreloadModule = { readonly entry: string; load: () => Promise<unknown> };

export function routeModulesForPage(page: string): PreloadModule[] {
    if (!Object.hasOwn(pages, page)) return [];
    if (page === routePublic.loading.id) return [sessionRestorationModule];
    const modules: PreloadModule[] = [routeModuleForPage(page)];
    const provider = providerForPage(page);
    if (provider) modules.push(provider);
    const deferred = deferredModuleForPage(page);
    if (deferred) modules.push(deferred);
    return modules;
}

export function prepareRoute(page: string): void {
    for (const module of routeModulesForPage(page)) {
        // The same rejected Promise will reach React's error boundary if rendered.
        void module.load().catch(() => {});
    }
}

// A selected or explicitly chosen candidate may warm static route modules
// concurrently with profile confirmation. Never mount views or start API reads.
export function prepareRouteWhileVerifying(page: string): void {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (canWarmRoute(page, { visible: document.visibilityState === 'visible', online: navigator.onLine,
        saveData: connection?.saveData, effectiveType: connection?.effectiveType, })) prepareRoute(page);
}

export function prepareInitialRoute(page: string): void {
    prepareRoute(visiblePage(page, false));
}
