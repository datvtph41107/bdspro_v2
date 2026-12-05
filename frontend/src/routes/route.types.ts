import type { ComponentType } from 'react';
import type { RouteDefinition } from '../config/routes.config.js';

// The metadata object is shared with navigation and browser matching.
// Bindings supply only the view and its layout.
export type RouteBinding = {
    route: RouteDefinition;
    component: ComponentType;
    layout: ComponentType;
};
