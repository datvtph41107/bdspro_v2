import React from 'react';
import StepUpFields from '../../views/security/components/StepUpFields/index.js';
import { useNavigation, useSession, useFeedback, useAuth, useAccount } from '../../app/context.js';
import DeleteAccount from '../../views/account/DeleteAccount/index.js';

export default function DeleteAccountRoute() {
  const { navigate, backToAccount } = useNavigation();
  const { selectionKey, user } = useSession();
  const { busy } = useFeedback();
  const { email, setEmail } = useAuth();
  const { deleteAccount, sensitivePage, stepUpReady, stepUp, stepUpFactor, stepUpCode, setStepUpFactor, setStepUpCode, stepUpFailed, retryStepUp, stepUpDisabled } = useAccount();
  const stepUpFields = sensitivePage ? <StepUpFields stepUpReady={stepUpReady} stepUp={stepUp}
    mfaFactor={stepUpFactor} mfaCode={stepUpCode} setMFAFactor={setStepUpFactor}
    setMFACode={setStepUpCode} busy={busy} failed={stepUpFailed} retry={retryStepUp}/> : null;
  return (
    <DeleteAccount key={selectionKey} user={user} busy={busy}
               deleteAccount={deleteAccount} back={backToAccount} forgot={()=>{navigate('forgot');setEmail(user?.email||'')}}
               workspaces={()=>navigate('workspaces')} stepUp={stepUpFields} stepUpDisabled={stepUpDisabled}/>
  );
}
