import React from 'react';
import StepUpFields from '../../views/security/components/StepUpFields/index.js';
import { useNavigation, useSession, useFeedback, useAccount } from '../../app/context.js';
import GoogleConnection from '../../views/security/GoogleConnection/index.js';

export default function GoogleConnectionRoute() {
  const { page, backToAccount } = useNavigation();
  const { selection, selectionKey, user, session } = useSession();
  const { busy } = useFeedback();
  const { changeGoogleConnection, sensitivePage, stepUpReady, stepUp, stepUpFactor, stepUpCode, setStepUpFactor, setStepUpCode, stepUpFailed, retryStepUp, stepUpDisabled } = useAccount();
  const stepUpFields = sensitivePage ? <StepUpFields stepUpReady={stepUpReady} stepUp={stepUp}
    mfaFactor={stepUpFactor} mfaCode={stepUpCode} setMFAFactor={setStepUpFactor}
    setMFACode={setStepUpCode} busy={busy} failed={stepUpFailed} retry={retryStepUp}/> : null;
  return (
    <GoogleConnection key={page+':'+selectionKey} page={page} user={user} selection={selection} busy={busy} session={session} changeConnection={changeGoogleConnection} back={backToAccount} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
  );
}
