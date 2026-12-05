import { RouteAccess, RouteGroup, RouteCollection } from './route.constants.ts';
import type { RouteAccessValue, RouteGroupValue, RouteCollectionValue } from './route.constants.ts';

type RouteInput = { id: string; path?: string };

export type RouteDefinition = Readonly<RouteInput & {
    layout: RouteGroupValue;
    access: RouteAccessValue;
    renderPath: string;
}>;

// Browser paths are resumable; internal verification screens are not.
export const transientRoutePath = (id: string) => '/_flow/' + id;

function defineRoute<T extends RouteInput & { access: RouteAccessValue }>(
    layout: RouteGroupValue,
    route: T,
): Readonly<T & RouteDefinition> {
    return Object.freeze({
        ...route,
        layout,
        renderPath: route.path ?? transientRoutePath(route.id),
    });
}

function privateRoute<T extends RouteInput>(route: T, layout: RouteGroupValue = RouteGroup.Workspace) {
    return defineRoute(layout, { ...route, access: RouteAccess.Session });
}

function publicRoute<T extends RouteInput>(route: T, access: RouteAccessValue = RouteAccess.Public) {
    return defineRoute(RouteGroup.Auth, { ...route, access });
}

// Verified session routes.
export const routePrivate = Object.freeze({
    workspaces: privateRoute({
        id: 'workspaces',
        path: '/workspaces',
    }),
    authorizedApps: privateRoute({
        id: 'authorized-apps',
        path: '/account/authorized-apps',
    }),
    googleLink: privateRoute({
        id: 'google-link',
    }),
    account: privateRoute({
        id: 'account',
        path: '/account',
    }),
    profile: privateRoute({
        id: 'profile',
        path: '/account/profile',
    }),
    createTeam: privateRoute({
        id: 'team-create',
        path: '/workspaces/create',
    }),
    teamProfile: privateRoute({
        id: 'team-profile',
        path: '/workspaces/:teamId/settings/profile',
    }),
    teamMembers: privateRoute({
        id: 'team-members',
        path: '/workspaces/:teamId/settings/members',
    }),
    teamAccess: privateRoute({
        id: 'team-access',
        path: '/workspaces/:teamId/settings/access',
    }),
    leaveTeam: privateRoute({
        id: 'team-leave',
        path: '/workspaces/:teamId/leave',
    }),
    personalWorkspace: privateRoute({
        id: 'personal-workspace',
        path: '/workspaces/personal',
    }),
    deleteAccount: privateRoute({
        id: 'delete-account',
    }),
    activeSessions: privateRoute({
        id: 'sessions',
        path: '/account/sessions',
    }),
    notifications: privateRoute({
        id: 'notifications',
        path: '/account/notifications',
    }),
    mfaSettings: privateRoute({
        id: 'mfa-settings',
        path: '/account/security',
    }),
    mfaEnrollment: privateRoute({
        id: 'mfa-enrollment',
    }),
    mfaRegenerate: privateRoute({
        id: 'mfa-regenerate',
    }),
    mfaDisable: privateRoute({
        id: 'mfa-disable',
    }),
    googleUnlink: privateRoute({
        id: 'unlink-google',
    }),
    changeEmailMailbox: privateRoute({
        id: 'change-email-mailbox',
    }),
    changeEmailMailboxSent: privateRoute({
        id: 'change-email-mailbox-sent',
    }),
    changeEmail: privateRoute({
        id: 'change-email',
    }),
    changeEmailSent: privateRoute({
        id: 'change-email-sent',
    }),
    changePassword: privateRoute({
        id: 'change-password',
    }),
    onboarding: privateRoute({
        id: 'onboarding',
    }, RouteGroup.Auth),
});

// Guest, proof and startup routes. These are the canonical config objects.
export const routePublic = Object.freeze({
    signInTimeout: publicRoute({
        id: 'sign-in-timeout',
    }, RouteAccess.Guest),
    signIn: publicRoute({
        id: 'login',
        path: '/sign-in',
    }, RouteAccess.Guest),
    mfaLogin: publicRoute({
        id: 'mfa-login',
    }),
    continueAccount: publicRoute({
        id: 'continue',
        path: '/continue',
    }, RouteAccess.Guest),
    recoverySent: publicRoute({
        id: 'email-sent',
    }),
    resetPassword: publicRoute({
        id: 'reset-link',
    }),
    resetSuccess: publicRoute({
        id: 'reset-success',
    }),
    signUp: publicRoute({
        id: 'register',
        path: '/sign-up',
    }, RouteAccess.Guest),
    forgotPassword: publicRoute({
        id: 'forgot',
        path: '/forgot-password',
    }),
    registrationCode: publicRoute({
        id: 'register-code',
    }),
    registrationLink: publicRoute({
        id: 'register-link',
    }),
    registrationVerified: publicRoute({
        id: 'register-verified',
    }),
    googleLinked: publicRoute({
        id: 'google-linked',
    }),
    googleUnlinked: publicRoute({
        id: 'google-unlinked',
    }),
    emailChangeAuthorize: publicRoute({
        id: 'change-email-authorize',
    }),
    emailChangeSentMailbox: publicRoute({
        id: 'change-email-sent-mailbox',
    }),
    emailChangeVerify: publicRoute({
        id: 'change-email-verify',
    }),
    emailChanged: publicRoute({
        id: 'email-changed',
    }),
    passwordChanged: publicRoute({
        id: 'password-changed',
    }),
    loading: publicRoute({
        id: 'loading',
    }),
});

// Public profile uses the isolated startup entry, not App's session-aware router.
export const publicProfileRoute = Object.freeze({ id: 'public-profile', path: '/u/:username' });

// Derived route metadata shares the canonical configuration owner.
// Navigation and matching are derived from config, never from React views.
export const pages: Readonly<Record<string, RouteDefinition>> = Object.freeze(Object.assign(Object.create(null), Object.fromEntries(
    [...Object.values(routePublic), ...Object.values(routePrivate)].map(route => [route.id, route]),
)));

export const workspacePages = Object.keys(pages).filter(id=>pages[id].layout===RouteGroup.Workspace);
export const activityPages = Object.values(routePrivate).map(route => route.id);
export const pagePaths = Object.freeze(Object.fromEntries(Object.entries(pages).filter(([,page])=>page.path).map(([id,page])=>[id,page.path])));
export const protectedPages = workspacePages.filter(id=>Boolean(pages[id].path));
export function canRenderWorkspace(page: string, selection: unknown, user: unknown): boolean {
  return Boolean(selection && user && pages[page]?.layout===RouteGroup.Workspace);
}
export function isActivityPage(page: string): boolean { return pages[page]?.access === RouteAccess.Session; }

// Browser paths are resumable; temporary verification screens exist only in the render location.
export const durableRoutes = Object.values(pages).flatMap(route => route.path
    ? [{ id: route.id, path: route.path, caseSensitive: true }]
    : []);
export const aliases = Object.freeze([
  { id: routePrivate.account.id, path: '/account/data', caseSensitive: true },
  { id: routePrivate.authorizedApps.id, path: '/account/sign-in-methods', caseSensitive: true },
]);
export const routePath = (id: string): string => pages[id]?.renderPath ?? transientRoutePath(id);

export function routeCollection(route: RouteDefinition | undefined): RouteCollectionValue {
  return route?.access === RouteAccess.Session ? RouteCollection.Private : RouteCollection.Public;
}
