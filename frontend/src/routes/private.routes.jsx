import React from 'react';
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
import { RouteCollection } from '~/config/route.constants.js';
import { viewFeatures } from './load.js';
import { createRoutes, RouteRenderer } from './compose.jsx';

/** @type {import('./compose.jsx').RouteBinding[]} */
export const privateRoutes = [
    // Session-bound onboarding
    {
        id: routePrivate.onboarding.id,
        path: routePrivate.onboarding.renderPath,
        component: Profile,
        layout: AuthLayout,
    },

    // Account and profile
    {
        id: routePrivate.account.id,
        path: routePrivate.account.renderPath,
        component: AccountSettings,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.profile.id,
        path: routePrivate.profile.renderPath,
        component: Profile,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.notifications.id,
        path: routePrivate.notifications.renderPath,
        component: Notifications,
        layout: WorkspaceLayout,
    },

    // Workspace and teams
    {
        id: routePrivate.workspaces.id,
        path: routePrivate.workspaces.renderPath,
        component: TeamList,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.personalWorkspace.id,
        path: routePrivate.personalWorkspace.renderPath,
        component: PersonalWorkspace,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.createTeam.id,
        path: routePrivate.createTeam.renderPath,
        component: CreateTeam,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.teamProfile.id,
        path: routePrivate.teamProfile.renderPath,
        component: TeamProfile,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.teamMembers.id,
        path: routePrivate.teamMembers.renderPath,
        component: TeamMembers,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.teamAccess.id,
        path: routePrivate.teamAccess.renderPath,
        component: TeamAccess,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.leaveTeam.id,
        path: routePrivate.leaveTeam.renderPath,
        component: LeaveTeam,
        layout: WorkspaceLayout,
    },

    // Account security
    {
        id: routePrivate.activeSessions.id,
        path: routePrivate.activeSessions.renderPath,
        component: ActiveSessions,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.authorizedApps.id,
        path: routePrivate.authorizedApps.renderPath,
        component: AuthorizedApps,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.deleteAccount.id,
        path: routePrivate.deleteAccount.renderPath,
        component: DeleteAccount,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.changePassword.id,
        path: routePrivate.changePassword.renderPath,
        component: ChangePassword,
        layout: WorkspaceLayout,
    },

    // Multi-factor authentication
    {
        id: routePrivate.mfaSettings.id,
        path: routePrivate.mfaSettings.renderPath,
        component: MFASettings,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.mfaEnrollment.id,
        path: routePrivate.mfaEnrollment.renderPath,
        component: viewFeatures[routePrivate.mfaEnrollment.deferredView].Component,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.mfaRegenerate.id,
        path: routePrivate.mfaRegenerate.renderPath,
        component: viewFeatures[routePrivate.mfaRegenerate.deferredView].Component,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.mfaDisable.id,
        path: routePrivate.mfaDisable.renderPath,
        component: viewFeatures[routePrivate.mfaDisable.deferredView].Component,
        layout: WorkspaceLayout,
    },

    // Account connection and email changes
    {
        id: routePrivate.googleLink.id,
        path: routePrivate.googleLink.renderPath,
        component: GoogleConnection,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.googleUnlink.id,
        path: routePrivate.googleUnlink.renderPath,
        component: GoogleConnection,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.changeEmailMailbox.id,
        path: routePrivate.changeEmailMailbox.renderPath,
        component: ChangeEmail,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.changeEmailMailboxSent.id,
        path: routePrivate.changeEmailMailboxSent.renderPath,
        component: EmailMailboxSent,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.changeEmail.id,
        path: routePrivate.changeEmail.renderPath,
        component: ChangeEmail,
        layout: WorkspaceLayout,
    },
    {
        id: routePrivate.changeEmailSent.id,
        path: routePrivate.changeEmailSent.renderPath,
        component: EmailSent,
        layout: WorkspaceLayout,
    },
];

const routes = createRoutes(privateRoutes, RouteCollection.Private);

export default function PrivateRoutes() {
    return <RouteRenderer routes={routes} />;
}
