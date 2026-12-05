import { lazy } from 'react';

// React.lazy caches its own render-time load. This tiny adapter additionally
// shares the promise with explicit preloading before the first render.
// Vite handles dependent chunk/CSS loading; no custom chunk cache or retry.
// A rejection remains visible to the error boundary; never replay an API operation.
export function lazyFeature(importModule) {
  let promise;
  const load=()=>promise??=importModule();
  return Object.freeze({Component:lazy(load),load});
}
