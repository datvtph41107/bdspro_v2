import React from 'react';
import { useSensitiveAction } from '~/views/security/components/StepUpFields';
import { useNavigation, useSession, useFeedback, useAccount } from '~/app/context.js';
import ChangeEmailContent from './ChangeEmailContent.jsx';

export default function ChangeEmail() {
  const { page, backToAccount } = useNavigation();
  const { selectionKey, user, available } = useSession();
  const { busy, serverErrors, clearFieldError } = useFeedback();
  const { newEmail, changeEmail } = useAccount();
  const stepUp = useSensitiveAction();
  return (
    <ChangeEmailContent key={page+':'+selectionKey} page={page} user={user} initialEmail={newEmail} available={available} busy={busy} serverErrors={serverErrors} clearFieldError={clearFieldError} changeEmail={input => changeEmail(input, stepUp.proof)} back={backToAccount} stepUp={stepUp.fields} stepUpDisabled={stepUp.disabled}/>
  );
}
