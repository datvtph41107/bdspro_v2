import React from 'react';
import StepUpFields from '../../views/security/components/StepUpFields/index.js';
import { useNavigation, useSession, useFeedback, useAccount } from '../../app/context.js';
import ChangeEmail from '../../views/account/ChangeEmail/index.js';

export default function ChangeEmailRoute() {
  const { page, backToAccount } = useNavigation();
  const { selectionKey, user, available } = useSession();
  const { busy } = useFeedback();
  const { newEmail, changeEmail, sensitivePage, stepUpReady, stepUp, stepUpFactor, stepUpCode, setStepUpFactor, setStepUpCode, stepUpFailed, retryStepUp, stepUpDisabled } = useAccount();
  const stepUpFields = sensitivePage ? <StepUpFields stepUpReady={stepUpReady} stepUp={stepUp}
    mfaFactor={stepUpFactor} mfaCode={stepUpCode} setMFAFactor={setStepUpFactor}
    setMFACode={setStepUpCode} busy={busy} failed={stepUpFailed} retry={retryStepUp}/> : null;
  return (
    <ChangeEmail key={page+':'+selectionKey} page={page} user={user} initialEmail={newEmail} available={available} busy={busy} changeEmail={changeEmail} back={backToAccount} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
  );
}
