import { lazy } from 'react';
import type { ComponentType } from 'react';

// React.lazy owns rendering; this adapter shares the import Promise with
// early preloading. Vite owns dependent chunks and CSS. No retry or asset cache.
export function lazyFeature<P>(importModule: () => Promise<{ default: ComponentType<P> }>) {
    let promise: ReturnType<typeof importModule> | undefined;
    const load = () => promise ??= importModule();
    return Object.freeze({ Component: lazy(load), load });
}
