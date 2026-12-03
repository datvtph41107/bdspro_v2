import React from 'react';
import { useNavigation, useSession, useFeedback, useAccount } from '../../app/context.js';
import ChangeEmail from '../../views/account/ChangeEmail/index.js';

export default function MailboxChangeEmailRoute() {
  const { page, backToAccount } = useNavigation();
  const { selectionKey, user, available } = useSession();
  const { busy } = useFeedback();
  const { newEmail, changeEmail, emailChangeAuthorization, emailChangeLink, stepUp, stepUpDisabled } = useAccount();
  return (
    <ChangeEmail key={page+':'+selectionKey} page={page} user={user} initialEmail={newEmail} emailChangeAuthorization={emailChangeAuthorization} emailChangeLink={emailChangeLink} available={available} busy={busy} changeEmail={changeEmail} back={backToAccount} stepUp={null} stepUpDisabled={false}/>
  );
}
