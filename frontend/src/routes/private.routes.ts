import AuthLayout from '~/layouts/AuthLayout';
import WorkspaceLayout from '~/layouts/WorkspaceLayout';
import GoogleConnection from '~/views/security/GoogleConnection';
import AccountSettings from '~/views/account/AccountSettings';
import Profile from '~/views/account/Profile';
import TeamList from '~/views/teams/TeamList';
import CreateTeam from '~/views/teams/CreateTeam';
import TeamProfile from '~/views/teams/TeamProfile';
import TeamMembers from '~/views/teams/TeamMembers';
import TeamAccess from '~/views/teams/TeamAccess';
import LeaveTeam from '~/views/teams/LeaveTeam';
import PersonalWorkspace from '~/views/workspaces/PersonalWorkspace';
import DeleteAccount from '~/views/account/DeleteAccount';
import ActiveSessions from '~/views/security/ActiveSessions';
import AuthorizedApps from '~/views/security/AuthorizedApps';
import Notifications from '~/views/account/Notifications';
import MFASettings from '~/views/security/MFASettings';
import ChangeEmail from '~/views/account/ChangeEmail';
import EmailMailboxSent from '~/views/account/EmailMailboxSent';
import EmailSent from '~/views/account/EmailSent';
import ChangePassword from '~/views/account/ChangePassword';
import { routePrivate } from '~/config/routes.config.js';
import { mfaEnrollmentModule, mfaManagementModule } from './deferredViews.js';
import type { RouteBinding } from './route.types.ts';

const MFAEnrollment = mfaEnrollmentModule.Component;
const MFAManagement = mfaManagementModule.Component;

export const privateRoutes = [
    // Session-bound onboarding
    {
        route: routePrivate.onboarding,
        component: Profile,
        layout: AuthLayout,
    },

    // Account and profile
    {
        route: routePrivate.account,
        component: AccountSettings,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.profile,
        component: Profile,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.notifications,
        component: Notifications,
        layout: WorkspaceLayout,
    },

    // Workspace and teams
    {
        route: routePrivate.workspaces,
        component: TeamList,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.personalWorkspace,
        component: PersonalWorkspace,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.createTeam,
        component: CreateTeam,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.teamProfile,
        component: TeamProfile,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.teamMembers,
        component: TeamMembers,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.teamAccess,
        component: TeamAccess,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.leaveTeam,
        component: LeaveTeam,
        layout: WorkspaceLayout,
    },

    // Account security
    {
        route: routePrivate.activeSessions,
        component: ActiveSessions,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.authorizedApps,
        component: AuthorizedApps,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.deleteAccount,
        component: DeleteAccount,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.changePassword,
        component: ChangePassword,
        layout: WorkspaceLayout,
    },

    // Multi-factor authentication
    {
        route: routePrivate.mfaSettings,
        component: MFASettings,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.mfaEnrollment,
        component: MFAEnrollment,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.mfaRegenerate,
        component: MFAManagement,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.mfaDisable,
        component: MFAManagement,
        layout: WorkspaceLayout,
    },

    // Account connection and email changes
    {
        route: routePrivate.googleLink,
        component: GoogleConnection,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.googleUnlink,
        component: GoogleConnection,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.changeEmailMailbox,
        component: ChangeEmail,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.changeEmailMailboxSent,
        component: EmailMailboxSent,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.changeEmail,
        component: ChangeEmail,
        layout: WorkspaceLayout,
    },
    {
        route: routePrivate.changeEmailSent,
        component: EmailSent,
        layout: WorkspaceLayout,
    },
] satisfies RouteBinding[];
