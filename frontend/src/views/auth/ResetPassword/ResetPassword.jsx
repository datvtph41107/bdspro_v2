import React from 'react';
import { useNavigation, useFeedback, useOperation } from '~/app/context.js';
import { useRecoveryFlow } from '~/app/flows/context.js';
import ResetPasswordContent from './ResetPasswordContent.jsx';

export default function ResetPassword() {
  const { navigate, backToAccount } = useNavigation();
  const { busy } = useOperation();
  const { serverErrors, clearFieldError } = useFeedback();
  const recovery = useRecoveryFlow();
  return (
    <ResetPasswordContent serverErrors={serverErrors} clearFieldError={clearFieldError} validation={recovery.validation} retry={recovery.retry} busy={busy} resetPassword={recovery.reset} back={backToAccount} forgot={()=>navigate('forgot')}/>
  );
}
