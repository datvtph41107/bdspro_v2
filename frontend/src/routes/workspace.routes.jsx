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
import { viewFeatures } from './load.js';
import ChangeEmail from '~/views/account/ChangeEmail';
import EmailMailboxSent from '~/views/account/EmailMailboxSent';
import EmailSent from '~/views/account/EmailSent';
import ChangePassword from '~/views/account/ChangePassword';
import { PageHeading } from '~/layouts/PageFrame';
import { GoogleLinkRoute, AccountRoute, ProfileRoute, WorkspacesRoute, CreateTeamRoute, TeamProfileRoute, TeamMembersRoute, TeamAccessRoute, LeaveTeamRoute, PersonalWorkspaceRoute, DeleteAccountRoute, ActiveSessionsRoute, AuthorizedAppsRoute, NotificationsRoute, MFASettingsRoute, MFAEnrollmentRoute, MFARegenerateRoute, MFADisableRoute, GoogleUnlinkRoute, ChangeEmailMailboxRoute, ChangeEmailMailboxSentRoute, ChangeEmailRoute, ChangeEmailSentRoute, ChangePasswordRoute } from './workspace.policy.js';
import { RouteGroup } from './constants.js';
import { createRouteGroup } from './compose.jsx';

// Explicit view and visual heading bindings; layout belongs to the group. null means the view owns
// its heading (including team breadcrumbs and the timeout illustration).
export const workspaceRoutes = {
    [GoogleLinkRoute.id]: { component: GoogleConnection, heading: PageHeading },
    [AccountRoute.id]: { component: AccountSettings, heading: PageHeading },
    [ProfileRoute.id]: { component: Profile, heading: PageHeading },
    [WorkspacesRoute.id]: { component: TeamList, heading: null },
    [CreateTeamRoute.id]: { component: CreateTeam, heading: null },
    [TeamProfileRoute.id]: { component: TeamProfile, heading: null },
    [TeamMembersRoute.id]: { component: TeamMembers, heading: null },
    [TeamAccessRoute.id]: { component: TeamAccess, heading: null },
    [LeaveTeamRoute.id]: { component: LeaveTeam, heading: null },
    [PersonalWorkspaceRoute.id]: { component: PersonalWorkspace, heading: PageHeading },
    [DeleteAccountRoute.id]: { component: DeleteAccount, heading: PageHeading },
    [ActiveSessionsRoute.id]: { component: ActiveSessions, heading: PageHeading },
    [AuthorizedAppsRoute.id]: { component: AuthorizedApps, heading: PageHeading },
    [NotificationsRoute.id]: { component: Notifications, heading: PageHeading },
    [MFASettingsRoute.id]: { component: MFASettings, heading: PageHeading },
    [MFAEnrollmentRoute.id]: { component: viewFeatures[MFAEnrollmentRoute.deferredView].Component, heading: PageHeading },
    [MFARegenerateRoute.id]: { component: viewFeatures[MFARegenerateRoute.deferredView].Component, heading: PageHeading },
    [MFADisableRoute.id]: { component: viewFeatures.mfaManagement.Component, heading: PageHeading },
    [GoogleUnlinkRoute.id]: { component: GoogleConnection, heading: PageHeading },
    [ChangeEmailMailboxRoute.id]: { component: ChangeEmail, heading: PageHeading },
    [ChangeEmailMailboxSentRoute.id]: { component: EmailMailboxSent, heading: PageHeading },
    [ChangeEmailRoute.id]: { component: ChangeEmail, heading: PageHeading },
    [ChangeEmailSentRoute.id]: { component: EmailSent, heading: PageHeading },
    [ChangePasswordRoute.id]: { component: ChangePassword, heading: PageHeading },
};

export default createRouteGroup(RouteGroup.Workspace, WorkspaceLayout, workspaceRoutes);
