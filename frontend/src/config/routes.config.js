import { RouteAccess, RouteGroup, FlowKind, DeferredView, RouteFeature, TeamChrome } from './route.constants.js';

// One policy owner. path is a resumable browser URL when supplied;
// renderPath also covers transient, in-memory proof routes.
export const transientRoutePath = id => '/_flow/' + id;

function defineRoute(layout, policy) {
    return Object.freeze({
        ...policy,
        layout,
        ...(policy.navSection === true ? { navSection: policy.id } : {}),
        renderPath: policy.path ?? transientRoutePath(policy.id),
    });
}

const workspacesRoute = defineRoute(RouteGroup.Workspace, {
    id: 'workspaces',
    activity: true,
    path: '/workspaces',
    feature: RouteFeature.Teams,
    access: RouteAccess.Session,
});

const authorizedAppsRoute = defineRoute(RouteGroup.Workspace, {
    id: 'authorized-apps',
    navSection: true,
    flow: FlowKind.Google,
    activity: true,
    path: '/account/authorized-apps',
    access: RouteAccess.Session,
});

const changeEmailSentRoute = defineRoute(RouteGroup.Workspace, {
    id: 'change-email-sent',
    flow: FlowKind.Email,
    activity: true,
    access: RouteAccess.Session,
});

// Verified session routes. These are the canonical config objects.
export const routePrivate = Object.freeze({
    workspaces: workspacesRoute,
    authorizedApps: authorizedAppsRoute,
    googleLink: defineRoute(RouteGroup.Workspace, {
        id: 'google-link',
        navSection: authorizedAppsRoute.id,
        flow: FlowKind.Google,
        stepUp: true,
        activity: true,
        access: RouteAccess.Session,
    }),
    account: defineRoute(RouteGroup.Workspace, {
        id: 'account',
        activity: true,
        path: '/account',
        access: RouteAccess.Session,
    }),
    profile: defineRoute(RouteGroup.Workspace, {
        id: 'profile',
        navSection: true,
        activity: true,
        path: '/account/profile',
        access: RouteAccess.Session,
    }),
    createTeam: defineRoute(RouteGroup.Workspace, {
        id: 'team-create',
        activity: true,
        path: '/workspaces/create',
        feature: RouteFeature.Teams,
        chrome: TeamChrome.Full,
        access: RouteAccess.Session,
    }),
    teamProfile: defineRoute(RouteGroup.Workspace, {
        id: 'team-profile',
        activity: true,
        path: '/workspaces/:teamId/settings/profile',
        feature: RouteFeature.Teams,
        chrome: TeamChrome.Team,
        access: RouteAccess.Session,
    }),
    teamMembers: defineRoute(RouteGroup.Workspace, {
        id: 'team-members',
        activity: true,
        path: '/workspaces/:teamId/settings/members',
        feature: RouteFeature.Teams,
        chrome: TeamChrome.Team,
        access: RouteAccess.Session,
    }),
    teamAccess: defineRoute(RouteGroup.Workspace, {
        id: 'team-access',
        activity: true,
        path: '/workspaces/:teamId/settings/access',
        feature: RouteFeature.Teams,
        chrome: TeamChrome.Team,
        access: RouteAccess.Session,
    }),
    leaveTeam: defineRoute(RouteGroup.Workspace, {
        id: 'team-leave',
        activity: true,
        path: '/workspaces/:teamId/leave',
        feature: RouteFeature.Teams,
        chrome: TeamChrome.Full,
        access: RouteAccess.Session,
    }),
    personalWorkspace: defineRoute(RouteGroup.Workspace, {
        id: 'personal-workspace',
        navSection: workspacesRoute.id,
        activity: true,
        path: '/workspaces/personal',
        access: RouteAccess.Session,
    }),
    deleteAccount: defineRoute(RouteGroup.Workspace, {
        id: 'delete-account',
        stepUp: true,
        activity: true,
        access: RouteAccess.Session,
    }),
    activeSessions: defineRoute(RouteGroup.Workspace, {
        id: 'sessions',
        navSection: true,
        activity: true,
        path: '/account/sessions',
        access: RouteAccess.Session,
    }),
    notifications: defineRoute(RouteGroup.Workspace, {
        id: 'notifications',
        navSection: true,
        activity: true,
        path: '/account/notifications',
        access: RouteAccess.Session,
    }),
    mfaSettings: defineRoute(RouteGroup.Workspace, {
        id: 'mfa-settings',
        activity: true,
        path: '/account/security',
        access: RouteAccess.Session,
    }),
    mfaEnrollment: defineRoute(RouteGroup.Workspace, {
        id: 'mfa-enrollment',
        deferredView: DeferredView.MFAEnrollment,
        activity: true,
        access: RouteAccess.Session,
    }),
    mfaRegenerate: defineRoute(RouteGroup.Workspace, {
        id: 'mfa-regenerate',
        deferredView: DeferredView.MFAManagement,
        activity: true,
        access: RouteAccess.Session,
    }),
    mfaDisable: defineRoute(RouteGroup.Workspace, {
        id: 'mfa-disable',
        deferredView: DeferredView.MFAManagement,
        activity: true,
        access: RouteAccess.Session,
    }),
    googleUnlink: defineRoute(RouteGroup.Workspace, {
        id: 'unlink-google',
        navSection: authorizedAppsRoute.id,
        flow: FlowKind.Google,
        stepUp: true,
        activity: true,
        access: RouteAccess.Session,
    }),
    changeEmailMailbox: defineRoute(RouteGroup.Workspace, {
        id: 'change-email-mailbox',
        flow: FlowKind.Email,
        activity: true,
        access: RouteAccess.Session,
    }),
    changeEmailMailboxSent: defineRoute(RouteGroup.Workspace, {
        id: 'change-email-mailbox-sent',
        flow: FlowKind.Email,
        activity: true,
        access: RouteAccess.Session,
    }),
    changeEmail: defineRoute(RouteGroup.Workspace, {
        id: 'change-email',
        flow: FlowKind.Email,
        stepUp: true,
        activity: true,
        access: RouteAccess.Session,
    }),
    changeEmailSent: changeEmailSentRoute,
    changePassword: defineRoute(RouteGroup.Workspace, {
        id: 'change-password',
        stepUp: true,
        activity: true,
        access: RouteAccess.Session,
    }),
    onboarding: defineRoute(RouteGroup.Auth, {
        id: 'onboarding',
        activity: true,
        access: RouteAccess.Session,
    }),
});

// Guest, proof and startup routes. These are the canonical config objects.
export const routePublic = Object.freeze({
    signInTimeout: defineRoute(RouteGroup.Auth, {
        id: 'sign-in-timeout',
        compact: true,
        compactFrame: true,
        access: RouteAccess.Guest,
    }),
    signIn: defineRoute(RouteGroup.Auth, {
        id: 'login',
        inspectCandidates: true,
        flow: FlowKind.Login,
        compact: true,
        compactFrame: true,
        path: '/sign-in',
        access: RouteAccess.Guest,
    }),
    mfaLogin: defineRoute(RouteGroup.Auth, {
        id: 'mfa-login',
        flow: FlowKind.Login,
        compact: true,
        access: RouteAccess.Public,
    }),
    continueAccount: defineRoute(RouteGroup.Auth, {
        id: 'continue',
        inspectCandidates: true,
        compact: true,
        compactFrame: true,
        path: '/continue',
        access: RouteAccess.Guest,
    }),
    recoverySent: defineRoute(RouteGroup.Auth, {
        id: 'email-sent',
        preserveProofOnSessionChange: true,
        flow: FlowKind.Recovery,
        compact: true,
        access: RouteAccess.Public,
    }),
    resetPassword: defineRoute(RouteGroup.Auth, {
        id: 'reset-link',
        preserveProofOnSessionChange: true,
        flow: FlowKind.Recovery,
        compact: true,
        access: RouteAccess.Public,
    }),
    resetSuccess: defineRoute(RouteGroup.Auth, {
        id: 'reset-success',
        preserveProofOnSessionChange: true,
        compact: true,
        access: RouteAccess.Public,
    }),
    signUp: defineRoute(RouteGroup.Auth, {
        id: 'register',
        signupIntro: true,
        flow: FlowKind.Login,
        compact: true,
        path: '/sign-up',
        access: RouteAccess.Guest,
    }),
    forgotPassword: defineRoute(RouteGroup.Auth, {
        id: 'forgot',
        preserveProofOnSessionChange: true,
        flow: FlowKind.Recovery,
        compact: true,
        path: '/forgot-password',
        access: RouteAccess.Public,
    }),
    registrationCode: defineRoute(RouteGroup.Auth, {
        id: 'register-code',
        preserveProofOnSessionChange: true,
        flow: FlowKind.Login,
        access: RouteAccess.Public,
    }),
    registrationLink: defineRoute(RouteGroup.Auth, {
        id: 'register-link',
        preserveProofOnSessionChange: true,
        flow: FlowKind.Login,
        access: RouteAccess.Public,
    }),
    registrationVerified: defineRoute(RouteGroup.Auth, {
        id: 'register-verified',
        preserveProofOnSessionChange: true,
        flow: FlowKind.Login,
        access: RouteAccess.Public,
    }),
    googleLinked: defineRoute(RouteGroup.Auth, {
        id: 'google-linked',
        access: RouteAccess.Public,
    }),
    googleUnlinked: defineRoute(RouteGroup.Auth, {
        id: 'google-unlinked',
        access: RouteAccess.Public,
    }),
    emailChangeAuthorize: defineRoute(RouteGroup.Auth, {
        id: 'change-email-authorize',
        flow: FlowKind.Email,
        access: RouteAccess.Public,
    }),
    emailChangeSentMailbox: defineRoute(RouteGroup.Auth, {
        id: 'change-email-sent-mailbox',
        flow: FlowKind.Email,
        copyFrom: changeEmailSentRoute.id,
        access: RouteAccess.Public,
    }),
    emailChangeVerify: defineRoute(RouteGroup.Auth, {
        id: 'change-email-verify',
        flow: FlowKind.Email,
        access: RouteAccess.Public,
    }),
    emailChanged: defineRoute(RouteGroup.Auth, {
        id: 'email-changed',
        access: RouteAccess.Public,
    }),
    passwordChanged: defineRoute(RouteGroup.Auth, {
        id: 'password-changed',
        access: RouteAccess.Public,
    }),
    loading: defineRoute(RouteGroup.Auth, {
        id: 'loading',
        compactFrame: true,
        access: RouteAccess.Public,
    }),
});

// Public profile uses the isolated startup entry, not App's session-aware router.
export const publicProfileRoute = Object.freeze({ id: 'public-profile', path: '/u/:username' });
