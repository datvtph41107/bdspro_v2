import React from 'react';
import { useNavigation, useOperation, useAuth } from '~/app/context.js';
import { useRecoveryFlow } from '~/app/flows/context.js';
import ForgotPasswordContent from './ForgotPasswordContent.jsx';

export default function ForgotPassword() {
  const { backToAccount } = useNavigation();
  const { busy } = useOperation();
  const { email, setEmail } = useAuth();
  const recovery = useRecoveryFlow();
  return (
    <ForgotPasswordContent email={email} setEmail={setEmail} busy={busy} submit={recovery.request} back={backToAccount}/>
  );
}
