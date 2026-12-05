import type { ComponentType } from 'react';

// One path from canonical config, with direct component/layout references.
// The renderer resolves access and identity from that path; no duplicate IDs.
export type RouteBinding = {
    path: string;
    component: ComponentType;
    layout: ComponentType;
};
