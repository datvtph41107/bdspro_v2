// IDE-only type contract. No JavaScript import or runtime payload.
type Canonical = typeof import('../../../resources/lang/en.json');
type Aliases = typeof import('../../../resources/lang/aliases.json');
type Merge<A,B> = A extends object ? B extends object ? {
  readonly [K in keyof A | keyof B]: K extends keyof A ? K extends keyof B ? Merge<A[K],B[K]> : A[K] : K extends keyof B ? B[K] : never
} : A : A;
export type Resources = Merge<Canonical,Aliases>;
type StringKey<T> = Extract<keyof T,string>;
type Groups<T> = { [K in StringKey<T>]: T[K] extends object ? K | `${K}.${Groups<T[K]>}` : never }[StringKey<T>];
export type Namespace = Groups<Resources>;
export type Copy<N extends string,T=Resources> = N extends `${infer H}.${infer R}` ? H extends keyof T ? Copy<R,T[H]> : never : N extends keyof T ? T[N] : never;
