import React from 'react';
import { useNavigation, useFeedback, useAuth } from '../../app/context.js';
import ForgotPassword from '../../views/auth/ForgotPassword/index.js';

export default function ForgotPasswordRoute() {
  const { backToAccount } = useNavigation();
  const { busy } = useFeedback();
  const { email, setEmail, recovery } = useAuth();
  return (
    <ForgotPassword email={email} setEmail={setEmail} busy={busy} submit={recovery.request} back={backToAccount}/>
  );
}
