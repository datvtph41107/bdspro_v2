import { RouteCollection } from '~/config/route.constants.ts';
import { privateRoutes } from './private.routes.ts';
import { createRoutes, RouteRenderer } from './RouteRenderer.tsx';

// Preserve the independent lazy entry and compile its bindings once.
const routes = createRoutes(privateRoutes, RouteCollection.Private);

export default function PrivateRoutes() {
    return <RouteRenderer routes={routes} />;
}
