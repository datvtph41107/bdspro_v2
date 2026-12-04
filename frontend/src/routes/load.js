import { lazyFeature } from '../app/lazy-feature.js';
import { RouteAccess } from '../config/route.constants.js';
import { pages, routeCollection } from './pages.js';
import { routePublic } from '../config/routes.config.js';
import { providerForPage } from '../app/authentication/providers.js';
import { routeGroups, deferredViews } from './route-groups.js';

export const groupFeatures = Object.freeze(Object.fromEntries(
    Object.entries(routeGroups).map(([id, group]) => [id, lazyFeature(group.component)]),
));

export const viewFeatures = Object.freeze(Object.fromEntries(
    Object.entries(deferredViews).map(([id, view]) => [id, lazyFeature(view.component)]),
));

export function prepareRoute(page) {
    const route = pages[page];
    if (!route) return;

    // Share import promises with React.lazy; preload route collection and authentication together.
    void groupFeatures[routeCollection(route)].load().catch(() => {});
    const provider = providerForPage(page);
    if (provider) void provider.load().catch(() => {});
    if (route.deferredView) void viewFeatures[route.deferredView].load().catch(() => {});
}

export function prepareInitialRoute(page) {
    prepareRoute(pages[page]?.access === RouteAccess.Session ? routePublic.loading.id : page);
}
