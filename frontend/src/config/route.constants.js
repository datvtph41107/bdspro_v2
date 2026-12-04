// Route-domain identities only. Native protocol/data literals stay at their boundaries.
export const RouteGroup = Object.freeze({ Auth: 'auth', Workspace: 'workspace' });
export const RouteAccess = Object.freeze({ Guest: 'guest', Public: 'public', Session: 'session' });
export const FlowKind = Object.freeze({ Login: 'login', Recovery: 'recovery', Email: 'email', Google: 'google' });
export const DeferredView = Object.freeze({ MFAEnrollment: 'mfaEnrollment', MFAManagement: 'mfaManagement' });
export const RouteFeature = Object.freeze({ Teams: 'teams' });
export const TeamChrome = Object.freeze({ Full: 'full', Team: 'team' });
export const teamIdParameter = ':teamId';

export const RouteCollection = Object.freeze({ Public: 'public', Private: 'private' });
