import React from 'react';
import { useSensitiveAction } from '../useSensitiveAction.jsx';
import { useNavigation, useSession, useFeedback, useAccount } from '../../app/context.js';
import ChangeEmail from '../../views/account/ChangeEmail/index.js';

export default function ChangeEmailRoute() {
  const { page, backToAccount } = useNavigation();
  const { selectionKey, user, available } = useSession();
  const { busy } = useFeedback();
  const { newEmail, changeEmail } = useAccount();
  const stepUp = useSensitiveAction();
  return (
    <ChangeEmail key={page+':'+selectionKey} page={page} user={user} initialEmail={newEmail} available={available} busy={busy} changeEmail={input => changeEmail(input, stepUp.proof)} back={backToAccount} stepUp={stepUp.fields} stepUpDisabled={stepUp.disabled}/>
  );
}
