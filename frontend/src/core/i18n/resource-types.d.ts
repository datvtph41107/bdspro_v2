// IDE-only: derive the contract directly from the canonical JSON.
// Never import a resource at a view's runtime just for type information.
type Canonical = typeof import('../../../resources/lang/en.json');
type ReadonlyTree<T> = T extends object ? {readonly [K in keyof T]: ReadonlyTree<T[K]>} : T;
export type Resources = ReadonlyTree<Canonical>;
