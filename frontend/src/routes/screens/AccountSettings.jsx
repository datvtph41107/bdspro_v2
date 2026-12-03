import React from 'react';
import { useNavigation, useSession, useFeedback, useAuth, useAccount } from '../../app/context.js';
import { sameRecord } from '../../core/session/session-store.js';
import AccountSettings from '../../views/account/AccountSettings/index.js';

export default function AccountSettingsRoute() {
  const { navigate } = useNavigation();
  const { selection, selectionKey, selectedRef, user, checkSelected, addAccount } = useSession();
  const { busy, perform } = useFeedback();
  const { email, setEmail } = useAuth();
  const { setNewEmail, changeEmail, changePassword, deleteAccount } = useAccount();
  return (
    <AccountSettings key={selectionKey+':'+user.email} user={user} sessionId={selection.id} busy={busy}
              changeEmail={address=>{navigate(user.hasPassword?'change-email':'change-email-mailbox');if(user.hasPassword)setNewEmail(address)}}
              changePassword={()=>{if(user.hasPassword)navigate('change-password');else{navigate('forgot');setEmail(user.email)}}}
              securitySettings={()=>{navigate('mfa-settings')}}
              perform={perform} signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}} deleteAccount={()=>navigate('delete-account')} viewTeams={()=>navigate('workspaces')}
              onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}} />
  );
}
