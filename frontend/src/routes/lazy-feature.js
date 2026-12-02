import { lazy } from 'react';

// One loader per feature. Preloading and rendering share the exact promise.
// A rejection remains visible to the error boundary; never replay an API operation.
export function lazyFeature(importModule) {
  let promise;
  const load=()=>promise??=importModule();
  return Object.freeze({Component:lazy(load),load});
}
