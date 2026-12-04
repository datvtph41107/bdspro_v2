import { ChangePasswordRoute, ForgotPasswordRoute, MFASettingsRoute, DeleteAccountRoute, WorkspacesRoute, ChangeEmailRoute, ChangeEmailMailboxRoute } from '~/routes/pages.js';
import React from 'react';
import { useNavigation, useSession, useSessionActions, useOperation, useAuth, useAccount } from '~/app/context.js';
import { useAccountScope } from '~/hooks/useAccountScope.js';
import AccountSettingsContent from './AccountSettingsContent.jsx';

export default function AccountSettings() {
  const { navigate } = useNavigation();
  const { selection, selectionKey, user } = useSession();
  const { addAccount } = useSessionActions();
  const { busy, perform } = useOperation();
  const scope = useAccountScope();
  const { setEmail } = useAuth();
  const { setNewEmail } = useAccount();
  return (
    <AccountSettingsContent key={selectionKey+':'+user.email} user={user} sessionId={selection.id} scopeKey={scope.key} isRouteCurrent={scope.current} busy={busy}
              changeEmail={address=>{navigate(user.hasPassword?ChangeEmailRoute.id:ChangeEmailMailboxRoute.id);if(user.hasPassword)setNewEmail(address)}}
              changePassword={()=>{if(user.hasPassword)navigate(ChangePasswordRoute.id);else{navigate(ForgotPasswordRoute.id);setEmail(user.email)}}}
              securitySettings={()=>{navigate(MFASettingsRoute.id)}}
              perform={perform} signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}} deleteAccount={()=>navigate(DeleteAccountRoute.id)} viewTeams={()=>navigate(WorkspacesRoute.id)}
              onInvalidSession={scope.onInvalidSession} />
  );
}
