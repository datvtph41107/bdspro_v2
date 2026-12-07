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
import { routePrivate } from '~/config/routes.config.ts';
import { mfaEnrollmentModule, mfaManagementModule } from './deferredViews.ts';
import type { RouteBinding } from './route.types.ts';

const MFAEnrollment = mfaEnrollmentModule.Component;
const MFAManagement = mfaManagementModule.Component;

export const privateRoutes: RouteBinding[] = [
    // Session-bound onboarding
    {
        path: routePrivate.onboarding.renderPath,
        component: Profile,
        layout: AuthLayout,
    },

    // Account and profile
    {
        path: routePrivate.account.renderPath,
        component: AccountSettings,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.profile.renderPath,
        component: Profile,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.notifications.renderPath,
        component: Notifications,
        layout: WorkspaceLayout,
    },

    // Workspace and teams
    {
        path: routePrivate.workspaces.renderPath,
        component: TeamList,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.personalWorkspace.renderPath,
        component: PersonalWorkspace,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.createTeam.renderPath,
        component: CreateTeam,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.teamProfile.renderPath,
        component: TeamProfile,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.teamMembers.renderPath,
        component: TeamMembers,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.teamAccess.renderPath,
        component: TeamAccess,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.leaveTeam.renderPath,
        component: LeaveTeam,
        layout: WorkspaceLayout,
    },

    // Account security
    {
        path: routePrivate.activeSessions.renderPath,
        component: ActiveSessions,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.authorizedApps.renderPath,
        component: AuthorizedApps,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.deleteAccount.renderPath,
        component: DeleteAccount,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.changePassword.renderPath,
        component: ChangePassword,
        layout: WorkspaceLayout,
    },

    // Multi-factor authentication
    {
        path: routePrivate.mfaSettings.renderPath,
        component: MFASettings,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.mfaEnrollment.renderPath,
        component: MFAEnrollment,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.mfaRegenerate.renderPath,
        component: MFAManagement,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.mfaDisable.renderPath,
        component: MFAManagement,
        layout: WorkspaceLayout,
    },

    // Account connection and email changes
    {
        path: routePrivate.googleLink.renderPath,
        component: GoogleConnection,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.googleUnlink.renderPath,
        component: GoogleConnection,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.changeEmailMailbox.renderPath,
        component: ChangeEmail,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.changeEmailMailboxSent.renderPath,
        component: EmailMailboxSent,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.changeEmail.renderPath,
        component: ChangeEmail,
        layout: WorkspaceLayout,
    },
    {
        path: routePrivate.changeEmailSent.renderPath,
        component: EmailSent,
        layout: WorkspaceLayout,
    },
];
