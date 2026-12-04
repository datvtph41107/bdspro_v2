import FactorField, { FactorSwitch } from '../../../../components/security/FactorField/index.js';
import { useResources } from '../../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../../../components/ui/Button/index.js';

export default function StepUpFields({stepUpReady,stepUp,mfaFactor,mfaCode,setMFAFactor,setMFACode,busy,failed,retry}) {
  const copy = useResources($ => $.security.StepUpFields);
  const stepUpText = useResources($ => $.feedback.stepUp);
  const common = useResources($ => $.common);
  if(failed)return <div className="stack"><small role="alert">{stepUpText.statusUnavailable}</small><Button variant="secondary" disabled={busy} onClick={retry}>{common.retry}</Button></div>;
  if(!stepUpReady)return <small role="status">{copy.reading_account_security_status}</small>;
  if(!stepUp.enabled)return null;
  return <>
    <FactorField factor={mfaFactor}
      name="mfaCode" value={mfaCode} disabled={busy} onChange={setMFACode}/>
    <FactorSwitch factor={mfaFactor} disabled={busy} onChange={setMFAFactor}/>
  </>;
}
