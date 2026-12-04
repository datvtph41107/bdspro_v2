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
import { createRouteGroup } from './compose.jsx';

// Explicit view, layout and visual heading bindings. null means the view owns
// its heading (including team breadcrumbs and the timeout illustration).
export const workspaceRoutes = {
    'google-link': { component: GoogleConnection, layout: WorkspaceLayout, heading: PageHeading },
    'account': { component: AccountSettings, layout: WorkspaceLayout, heading: PageHeading },
    'profile': { component: Profile, layout: WorkspaceLayout, heading: PageHeading },
    'workspaces': { component: TeamList, layout: WorkspaceLayout, heading: null },
    'team-create': { component: CreateTeam, layout: WorkspaceLayout, heading: null },
    'team-profile': { component: TeamProfile, layout: WorkspaceLayout, heading: null },
    'team-members': { component: TeamMembers, layout: WorkspaceLayout, heading: null },
    'team-access': { component: TeamAccess, layout: WorkspaceLayout, heading: null },
    'team-leave': { component: LeaveTeam, layout: WorkspaceLayout, heading: null },
    'personal-workspace': { component: PersonalWorkspace, layout: WorkspaceLayout, heading: PageHeading },
    'delete-account': { component: DeleteAccount, layout: WorkspaceLayout, heading: PageHeading },
    'sessions': { component: ActiveSessions, layout: WorkspaceLayout, heading: PageHeading },
    'authorized-apps': { component: AuthorizedApps, layout: WorkspaceLayout, heading: PageHeading },
    'notifications': { component: Notifications, layout: WorkspaceLayout, heading: PageHeading },
    'mfa-settings': { component: MFASettings, layout: WorkspaceLayout, heading: PageHeading },
    'mfa-enrollment': { component: viewFeatures.mfaEnrollment.Component, layout: WorkspaceLayout, heading: PageHeading },
    'mfa-regenerate': { component: viewFeatures.mfaManagement.Component, layout: WorkspaceLayout, heading: PageHeading },
    'mfa-disable': { component: viewFeatures.mfaManagement.Component, layout: WorkspaceLayout, heading: PageHeading },
    'unlink-google': { component: GoogleConnection, layout: WorkspaceLayout, heading: PageHeading },
    'change-email-mailbox': { component: ChangeEmail, layout: WorkspaceLayout, heading: PageHeading },
    'change-email-mailbox-sent': { component: EmailMailboxSent, layout: WorkspaceLayout, heading: PageHeading },
    'change-email': { component: ChangeEmail, layout: WorkspaceLayout, heading: PageHeading },
    'change-email-sent': { component: EmailSent, layout: WorkspaceLayout, heading: PageHeading },
    'change-password': { component: ChangePassword, layout: WorkspaceLayout, heading: PageHeading },
};

export default createRouteGroup('workspace', workspaceRoutes);
