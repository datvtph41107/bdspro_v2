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
              changeEmail={address=>{navigate(user.hasPassword?'change-email':'change-email-mailbox');if(user.hasPassword)setNewEmail(address)}}
              changePassword={()=>{if(user.hasPassword)navigate('change-password');else{navigate('forgot');setEmail(user.email)}}}
              securitySettings={()=>{navigate('mfa-settings')}}
              perform={perform} signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}} deleteAccount={()=>navigate('delete-account')} viewTeams={()=>navigate('workspaces')}
              onInvalidSession={scope.onInvalidSession} />
  );
}
