import React from 'react';
import { useNavigation, useFeedback, useAuth } from '../../app/context.js';
import ResetPassword from '../../views/auth/ResetPassword/index.js';

export default function ResetPasswordRoute() {
  const { navigate, backToAccount } = useNavigation();
  const { busy, serverErrors, clearFieldError } = useFeedback();
  const { recovery } = useAuth();
  return (
    <ResetPassword serverErrors={serverErrors} clearFieldError={clearFieldError} validation={recovery.validation} retry={recovery.retry} busy={busy} resetPassword={recovery.reset} back={backToAccount} forgot={()=>navigate('forgot')}/>
  );
}
