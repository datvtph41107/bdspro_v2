import React from 'react';
import { useNavigation } from '~/routes/context.js';
import { routeModuleForPage } from './load.js';
import { pages } from './pages.js';

export default function AppRoutes() {
    const { viewPage } = useNavigation();
    if (!Object.hasOwn(pages, viewPage)) return null;
    const Routes = routeModuleForPage(viewPage).Component;
    return <Routes />;
}
