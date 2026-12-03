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
import MFAEnrollment from '~/views/security/MFAEnrollment';
import MFAManagement from '~/views/security/MFAManagement';
import ChangeEmail from '~/views/account/ChangeEmail';
import EmailMailboxSent from '~/views/account/EmailMailboxSent';
import EmailSent from '~/views/account/EmailSent';
import ChangePassword from '~/views/account/ChangePassword';
import { createRouteGroup } from './compose.jsx';

// Component bindings only. Route policies and paths have one independent owner.
export const workspaceRoutes = {
    'google-link': { component: GoogleConnection, layout: WorkspaceLayout },
    'account': { component: AccountSettings, layout: WorkspaceLayout },
    'profile': { component: Profile, layout: WorkspaceLayout },
    'workspaces': { component: TeamList, layout: WorkspaceLayout },
    'team-create': { component: CreateTeam, layout: WorkspaceLayout },
    'team-profile': { component: TeamProfile, layout: WorkspaceLayout },
    'team-members': { component: TeamMembers, layout: WorkspaceLayout },
    'team-access': { component: TeamAccess, layout: WorkspaceLayout },
    'team-leave': { component: LeaveTeam, layout: WorkspaceLayout },
    'personal-workspace': { component: PersonalWorkspace, layout: WorkspaceLayout },
    'delete-account': { component: DeleteAccount, layout: WorkspaceLayout },
    'sessions': { component: ActiveSessions, layout: WorkspaceLayout },
    'authorized-apps': { component: AuthorizedApps, layout: WorkspaceLayout },
    'notifications': { component: Notifications, layout: WorkspaceLayout },
    'mfa-settings': { component: MFASettings, layout: WorkspaceLayout },
    'mfa-enrollment': { component: MFAEnrollment, layout: WorkspaceLayout },
    'mfa-regenerate': { component: MFAManagement, layout: WorkspaceLayout },
    'mfa-disable': { component: MFAManagement, layout: WorkspaceLayout },
    'unlink-google': { component: GoogleConnection, layout: WorkspaceLayout },
    'change-email-mailbox': { component: ChangeEmail, layout: WorkspaceLayout },
    'change-email-mailbox-sent': { component: EmailMailboxSent, layout: WorkspaceLayout },
    'change-email': { component: ChangeEmail, layout: WorkspaceLayout },
    'change-email-sent': { component: EmailSent, layout: WorkspaceLayout },
    'change-password': { component: ChangePassword, layout: WorkspaceLayout },
};

export default createRouteGroup('workspace', workspaceRoutes);
