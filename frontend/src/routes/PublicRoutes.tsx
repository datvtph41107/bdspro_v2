import { RouteCollection } from '~/config/route.constants.ts';
import { publicRoutes } from './public.routes.ts';
import { createRoutes, RouteRenderer } from './RouteRenderer.tsx';

// Preserve the independent lazy entry and compile its bindings once.
const routes = createRoutes(publicRoutes, RouteCollection.Public);

export default function PublicRoutes() {
    return <RouteRenderer routes={routes} />;
}
