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
import { PageHeading } from '~/layouts/PageFrame';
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
        heading: PageHeading,
    },

    // Account and profile
    {
        id: routePrivate.account.id,
        path: routePrivate.account.renderPath,
        component: AccountSettings,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.profile.id,
        path: routePrivate.profile.renderPath,
        component: Profile,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.notifications.id,
        path: routePrivate.notifications.renderPath,
        component: Notifications,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },

    // Workspace and teams
    {
        id: routePrivate.workspaces.id,
        path: routePrivate.workspaces.renderPath,
        component: TeamList,
        layout: WorkspaceLayout,
        heading: null,
    },
    {
        id: routePrivate.personalWorkspace.id,
        path: routePrivate.personalWorkspace.renderPath,
        component: PersonalWorkspace,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.createTeam.id,
        path: routePrivate.createTeam.renderPath,
        component: CreateTeam,
        layout: WorkspaceLayout,
        heading: null,
    },
    {
        id: routePrivate.teamProfile.id,
        path: routePrivate.teamProfile.renderPath,
        component: TeamProfile,
        layout: WorkspaceLayout,
        heading: null,
    },
    {
        id: routePrivate.teamMembers.id,
        path: routePrivate.teamMembers.renderPath,
        component: TeamMembers,
        layout: WorkspaceLayout,
        heading: null,
    },
    {
        id: routePrivate.teamAccess.id,
        path: routePrivate.teamAccess.renderPath,
        component: TeamAccess,
        layout: WorkspaceLayout,
        heading: null,
    },
    {
        id: routePrivate.leaveTeam.id,
        path: routePrivate.leaveTeam.renderPath,
        component: LeaveTeam,
        layout: WorkspaceLayout,
        heading: null,
    },

    // Account security
    {
        id: routePrivate.activeSessions.id,
        path: routePrivate.activeSessions.renderPath,
        component: ActiveSessions,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.authorizedApps.id,
        path: routePrivate.authorizedApps.renderPath,
        component: AuthorizedApps,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.deleteAccount.id,
        path: routePrivate.deleteAccount.renderPath,
        component: DeleteAccount,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.changePassword.id,
        path: routePrivate.changePassword.renderPath,
        component: ChangePassword,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },

    // Multi-factor authentication
    {
        id: routePrivate.mfaSettings.id,
        path: routePrivate.mfaSettings.renderPath,
        component: MFASettings,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.mfaEnrollment.id,
        path: routePrivate.mfaEnrollment.renderPath,
        component: viewFeatures[routePrivate.mfaEnrollment.deferredView].Component,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.mfaRegenerate.id,
        path: routePrivate.mfaRegenerate.renderPath,
        component: viewFeatures[routePrivate.mfaRegenerate.deferredView].Component,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.mfaDisable.id,
        path: routePrivate.mfaDisable.renderPath,
        component: viewFeatures[routePrivate.mfaDisable.deferredView].Component,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },

    // Account connection and email changes
    {
        id: routePrivate.googleLink.id,
        path: routePrivate.googleLink.renderPath,
        component: GoogleConnection,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.googleUnlink.id,
        path: routePrivate.googleUnlink.renderPath,
        component: GoogleConnection,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.changeEmailMailbox.id,
        path: routePrivate.changeEmailMailbox.renderPath,
        component: ChangeEmail,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.changeEmailMailboxSent.id,
        path: routePrivate.changeEmailMailboxSent.renderPath,
        component: EmailMailboxSent,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.changeEmail.id,
        path: routePrivate.changeEmail.renderPath,
        component: ChangeEmail,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
    {
        id: routePrivate.changeEmailSent.id,
        path: routePrivate.changeEmailSent.renderPath,
        component: EmailSent,
        layout: WorkspaceLayout,
        heading: PageHeading,
    },
];

const routes = createRoutes(privateRoutes, RouteCollection.Private);

export default function PrivateRoutes() {
    return <RouteRenderer routes={routes} />;
}
