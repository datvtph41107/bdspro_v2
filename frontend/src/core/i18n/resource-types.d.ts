// IDE-only: derive the contract directly from the canonical JSON.
// Never import a resource at a view's runtime just for type information.
type Canonical = typeof import('../../../resources/lang/en.json');
type ReadonlyTree<T> = T extends object ? {readonly [K in keyof T]: ReadonlyTree<T[K]>} : T;
export type Resources = ReadonlyTree<Canonical>;
type StringKey<T> = Extract<keyof T,string>;
type Groups<T,Depth extends readonly unknown[] = []> = Depth['length'] extends 6 ? never : { [K in StringKey<T>]: T[K] extends object ? K | `${K}.${Groups<T[K],[...Depth,unknown]>}` : never }[StringKey<T>];
export type Namespace = Groups<Resources>;
export type Copy<N extends string,T=Resources> = N extends `${infer H}.${infer R}` ? H extends keyof T ? Copy<R,T[H]> : never : N extends keyof T ? T[N] : never;
