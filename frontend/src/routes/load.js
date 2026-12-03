import { lazyFeature } from './lazy-feature.js';
import { pages } from './pages.js';
import { flows } from './flows.js';
import { routeGroups } from './route-groups.js';

export const groupFeatures = Object.freeze(Object.fromEntries(
    Object.entries(routeGroups).map(([id, group]) => [id, lazyFeature(group.component)]),
));

export const flowFeatures = Object.freeze(Object.fromEntries(
    Object.entries(flows).map(([id, flow]) => [id, lazyFeature(flow.component)]),
));

export const SessionExpiredDialog = lazyFeature(
    () => import('../views/security/components/SessionExpiredDialog/index.js'),
);

export function prepareRoute(page) {
    const route = pages[page];
    if (!route) return;

    // Share the same promise with React.lazy; preload groups and flows in parallel.
    void groupFeatures[route.layout].load().catch(() => {});
    if (route.flow) void flowFeatures[route.flow].load().catch(() => {});
}

export function prepareInitialRoute(page) {
    prepareRoute(pages[page]?.access === 'session' ? 'loading' : page);
}
