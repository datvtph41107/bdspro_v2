import React from 'react';
import StepUpFields from '../../views/security/components/StepUpFields/index.js';
import { useNavigation, useSession, useFeedback, useAuth, useAccount } from '../../app/context.js';
import ChangePassword from '../../views/account/ChangePassword/index.js';

export default function ChangePasswordRoute() {
  const { navigate, backToAccount } = useNavigation();
  const { selectionKey, user } = useSession();
  const { busy } = useFeedback();
  const { email, setEmail } = useAuth();
  const { changePassword, sensitivePage, stepUpReady, stepUp, stepUpFactor, stepUpCode, setStepUpFactor, setStepUpCode, stepUpFailed, retryStepUp, stepUpDisabled } = useAccount();
  const stepUpFields = sensitivePage ? <StepUpFields stepUpReady={stepUpReady} stepUp={stepUp}
    mfaFactor={stepUpFactor} mfaCode={stepUpCode} setMFAFactor={setStepUpFactor}
    setMFACode={setStepUpCode} busy={busy} failed={stepUpFailed} retry={retryStepUp}/> : null;
  return (
    <ChangePassword key={selectionKey} user={user} busy={busy}
               changePassword={changePassword} back={backToAccount} forgot={()=>{navigate('forgot');setEmail(user?.email||'')}}
               stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
  );
}
