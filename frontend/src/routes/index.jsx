import React from 'react';

import { useNavigation } from '~/app/context.js';
import { groupFeatures } from './load.js';
import { pages } from './pages.js';

export default function AppRoutes() {
    const { viewPage } = useNavigation();
    const group = groupFeatures[pages[viewPage]?.layout];
    if (!group) return null;

    const Routes = group.Component;
    return <Routes />;
}
