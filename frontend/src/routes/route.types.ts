import type { ComponentType } from 'react';

export type RouteBinding = {
    id: string;
    path: string;
    component: ComponentType;
    layout: ComponentType;
};
