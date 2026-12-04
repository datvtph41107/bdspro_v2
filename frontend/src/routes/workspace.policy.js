import { RouteAccess, FlowKind, DeferredView, RouteFeature, TeamChrome } from './constants.js';

// Named definitions own identity and policy; registry is derived below.

export const WorkspacesRoute = Object.freeze({
    id: 'workspaces',
    activity: true,
    path: '/workspaces',
    feature: RouteFeature.Teams,
    access: RouteAccess.Session,
});

export const AuthorizedAppsRoute = Object.freeze({
    id: 'authorized-apps',
    navSection: true,
    flow: FlowKind.Google,
    activity: true,
    path: '/account/authorized-apps',
    access: RouteAccess.Session,
});

export const GoogleLinkRoute = Object.freeze({
    id: 'google-link',
    navSection: AuthorizedAppsRoute.id,
    flow: FlowKind.Google,
    stepUp: true,
    activity: true,
    access: RouteAccess.Session,
});

export const AccountRoute = Object.freeze({
    id: 'account',
    activity: true,
    path: '/account',
    access: RouteAccess.Session,
});

export const ProfileRoute = Object.freeze({
    id: 'profile',
    navSection: true,
    activity: true,
    path: '/account/profile',
    access: RouteAccess.Session,
});

export const CreateTeamRoute = Object.freeze({
    id: 'team-create',
    activity: true,
    path: '/workspaces/create',
    feature: RouteFeature.Teams,
    chrome: TeamChrome.Full,
    access: RouteAccess.Session,
});

export const TeamProfileRoute = Object.freeze({
    id: 'team-profile',
    activity: true,
    path: '/workspaces/:teamId/settings/profile',
    feature: RouteFeature.Teams,
    chrome: TeamChrome.Team,
    access: RouteAccess.Session,
});

export const TeamMembersRoute = Object.freeze({
    id: 'team-members',
    activity: true,
    path: '/workspaces/:teamId/settings/members',
    feature: RouteFeature.Teams,
    chrome: TeamChrome.Team,
    access: RouteAccess.Session,
});

export const TeamAccessRoute = Object.freeze({
    id: 'team-access',
    activity: true,
    path: '/workspaces/:teamId/settings/access',
    feature: RouteFeature.Teams,
    chrome: TeamChrome.Team,
    access: RouteAccess.Session,
});

export const LeaveTeamRoute = Object.freeze({
    id: 'team-leave',
    activity: true,
    path: '/workspaces/:teamId/leave',
    feature: RouteFeature.Teams,
    chrome: TeamChrome.Full,
    access: RouteAccess.Session,
});

export const PersonalWorkspaceRoute = Object.freeze({
    id: 'personal-workspace',
    navSection: WorkspacesRoute.id,
    activity: true,
    path: '/workspaces/personal',
    access: RouteAccess.Session,
});

export const DeleteAccountRoute = Object.freeze({
    id: 'delete-account',
    stepUp: true,
    activity: true,
    access: RouteAccess.Session,
});

export const ActiveSessionsRoute = Object.freeze({
    id: 'sessions',
    navSection: true,
    activity: true,
    path: '/account/sessions',
    access: RouteAccess.Session,
});

export const NotificationsRoute = Object.freeze({
    id: 'notifications',
    navSection: true,
    activity: true,
    path: '/account/notifications',
    access: RouteAccess.Session,
});

export const MFASettingsRoute = Object.freeze({
    id: 'mfa-settings',
    activity: true,
    path: '/account/security',
    access: RouteAccess.Session,
});

export const MFAEnrollmentRoute = Object.freeze({
    id: 'mfa-enrollment',
    deferredView: DeferredView.MFAEnrollment,
    activity: true,
    access: RouteAccess.Session,
});

export const MFARegenerateRoute = Object.freeze({
    id: 'mfa-regenerate',
    deferredView: DeferredView.MFAManagement,
    activity: true,
    access: RouteAccess.Session,
});

export const MFADisableRoute = Object.freeze({
    id: 'mfa-disable',
    deferredView: DeferredView.MFAManagement,
    activity: true,
    access: RouteAccess.Session,
});

export const GoogleUnlinkRoute = Object.freeze({
    id: 'unlink-google',
    navSection: AuthorizedAppsRoute.id,
    flow: FlowKind.Google,
    stepUp: true,
    activity: true,
    access: RouteAccess.Session,
});

export const ChangeEmailMailboxRoute = Object.freeze({
    id: 'change-email-mailbox',
    flow: FlowKind.Email,
    activity: true,
    access: RouteAccess.Session,
});

export const ChangeEmailMailboxSentRoute = Object.freeze({
    id: 'change-email-mailbox-sent',
    flow: FlowKind.Email,
    activity: true,
    access: RouteAccess.Session,
});

export const ChangeEmailRoute = Object.freeze({
    id: 'change-email',
    flow: FlowKind.Email,
    stepUp: true,
    activity: true,
    access: RouteAccess.Session,
});

export const ChangeEmailSentRoute = Object.freeze({
    id: 'change-email-sent',
    flow: FlowKind.Email,
    activity: true,
    access: RouteAccess.Session,
});

export const ChangePasswordRoute = Object.freeze({
    id: 'change-password',
    stepUp: true,
    activity: true,
    access: RouteAccess.Session,
});

export const workspacePages = Object.freeze(Object.fromEntries([
    GoogleLinkRoute,
    AccountRoute,
    ProfileRoute,
    WorkspacesRoute,
    CreateTeamRoute,
    TeamProfileRoute,
    TeamMembersRoute,
    TeamAccessRoute,
    LeaveTeamRoute,
    PersonalWorkspaceRoute,
    DeleteAccountRoute,
    ActiveSessionsRoute,
    AuthorizedAppsRoute,
    NotificationsRoute,
    MFASettingsRoute,
    MFAEnrollmentRoute,
    MFARegenerateRoute,
    MFADisableRoute,
    GoogleUnlinkRoute,
    ChangeEmailMailboxRoute,
    ChangeEmailMailboxSentRoute,
    ChangeEmailRoute,
    ChangeEmailSentRoute,
    ChangePasswordRoute,
].map(route => [route.id, route])));
