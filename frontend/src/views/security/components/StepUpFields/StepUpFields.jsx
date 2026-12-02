import { factorInput, normalizeFactorCode } from '../../../../core/security/mfa-factor.js';
import { useResources } from '../../../../core/i18n/index.js';
import React from 'react';
import { Button, Input } from '../../../../components/ui/index.jsx';
export default function StepUpFields({stepUpReady,stepUp,mfaFactor,mfaCode,setMFAFactor,setMFACode,busy}) {
  const copy=useResources().security.StepUpFields;
  return <>{!stepUpReady ? <small>{copy.reading_account_security_status}</small> : stepUp.enabled && <>
                <label>{mfaFactor === 'totp' ? copy.authenticator_code : copy.recovery_code}
                  <Input required type="text" autoComplete="one-time-code" {...factorInput(mfaFactor)}
                     
                    value={mfaCode} disabled={busy} onChange={e => setMFACode(normalizeFactorCode(mfaFactor, e.target.value))} />
                </label>
                <Button type="button" variant="secondary" disabled={busy} onClick={() => { setMFAFactor(mfaFactor === 'totp' ? 'recovery' : 'totp'); setMFACode(''); }}>
                  {mfaFactor === 'totp' ? copy.use_a_recovery_code : copy.use_authenticator_code}
                </Button>
              </>}</>;
}
