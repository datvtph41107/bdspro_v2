import React from 'react';
import { useNavigation, useFeedback, useAuth } from '~/app/context.js';
import ResetPasswordContent from './ResetPasswordContent.jsx';

export default function ResetPassword() {
  const { navigate, backToAccount } = useNavigation();
  const { busy, serverErrors, clearFieldError } = useFeedback();
  const { recovery } = useAuth();
  return (
    <ResetPasswordContent serverErrors={serverErrors} clearFieldError={clearFieldError} validation={recovery.validation} retry={recovery.retry} busy={busy} resetPassword={recovery.reset} back={backToAccount} forgot={()=>navigate('forgot')}/>
  );
}
