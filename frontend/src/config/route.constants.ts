// Route-domain identities only. Native protocol/data literals stay at their boundaries.
export const RouteGroup = Object.freeze({ Auth: 'auth', Workspace: 'workspace' });
export const RouteAccess = Object.freeze({ Guest: 'guest', Public: 'public', Session: 'session' });
export const teamIdParameter = ':teamId';
export const workspaceIdParameter = ':workspaceId';

export const RouteCollection = Object.freeze({ Public: 'public', Private: 'private' });

export type RouteGroupValue = (typeof RouteGroup)[keyof typeof RouteGroup];
export type RouteAccessValue = (typeof RouteAccess)[keyof typeof RouteAccess];
export type RouteCollectionValue = (typeof RouteCollection)[keyof typeof RouteCollection];
