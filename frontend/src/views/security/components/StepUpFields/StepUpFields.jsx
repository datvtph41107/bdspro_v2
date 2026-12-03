import FactorField from '../../../../components/security/FactorField/index.js';
import { useResources } from '../../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../../../components/ui/Button/index.js';

export default function StepUpFields({stepUpReady,stepUp,mfaFactor,mfaCode,setMFAFactor,setMFACode,busy,failed,retry}) {
  const resources=useResources(),copy=resources.security.StepUpFields;
  if(failed)return <div className="stack"><small role="alert">{resources.feedback.stepUp.statusUnavailable}</small><Button variant="secondary" disabled={busy} onClick={retry}>{resources.common.retry}</Button></div>;
  if(!stepUpReady)return <small role="status">{copy.reading_account_security_status}</small>;
  if(!stepUp.enabled)return null;
  return <>
    <FactorField factor={mfaFactor} label={mfaFactor==='totp'?copy.authenticator_code:copy.recovery_code}
      name="mfaCode" value={mfaCode} disabled={busy} onChange={setMFACode}/>
    <Button type="button" variant="secondary" disabled={busy} onClick={()=>{setMFAFactor(mfaFactor==='totp'?'recovery':'totp');setMFACode('')}}>
      {mfaFactor==='totp'?copy.use_a_recovery_code:copy.use_authenticator_code}
    </Button>
  </>;
}
