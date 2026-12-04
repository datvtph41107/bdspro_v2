// Route-domain identities only. Native protocol/data literals stay at their boundaries.
export const RouteGroup = Object.freeze({ Auth: 'auth', Workspace: 'workspace' });
export const RouteAccess = Object.freeze({ Guest: 'guest', Public: 'public', Session: 'session' });
export const teamIdParameter = ':teamId';

export const RouteCollection = Object.freeze({ Public: 'public', Private: 'private' });
