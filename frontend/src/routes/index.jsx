import React from 'react';
import { useNavigation } from '~/routes/context.js';
import { RouteCollection } from '~/config/route.constants.js';
import { groupFeatures } from './load.js';
import { pages, routeCollection } from './pages.js';

const PublicRoutes = groupFeatures[RouteCollection.Public].Component;
const PrivateRoutes = groupFeatures[RouteCollection.Private].Component;

export default function AppRoutes() {
    const { viewPage } = useNavigation();
    const route = pages[viewPage];
    if (!route) return null;
    return routeCollection(route) === RouteCollection.Private ? <PrivateRoutes /> : <PublicRoutes />;
}
