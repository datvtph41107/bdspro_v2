import React from 'react';
import { Button, Input } from '../../../components/ui/index.jsx';
export default function StepUpFields({stepUpReady,stepUp,mfaFactor,mfaCode,setMFAFactor,setMFACode,busy}) {
  return <>{!stepUpReady ? <small>Reading account security status…</small> : stepUp.enabled && <>
                <label>{mfaFactor === 'totp' ? 'Authenticator code' : 'Recovery code'}
                  <Input required type="text" autoComplete="one-time-code" inputMode={mfaFactor === 'totp' ? 'numeric' : 'text'}
                    pattern={mfaFactor === 'totp' ? '[0-9]{6}' : undefined} maxLength={mfaFactor === 'totp' ? 6 : 32}
                    value={mfaCode} disabled={busy} onChange={e => setMFACode(mfaFactor === 'totp' ? e.target.value.replace(/[^0-9]/g,'') : e.target.value)} />
                </label>
                <Button type="button" variant="secondary" disabled={busy} onClick={() => { setMFAFactor(mfaFactor === 'totp' ? 'recovery' : 'totp'); setMFACode(''); }}>
                  {mfaFactor === 'totp' ? 'Use a recovery code' : 'Use authenticator code'}
                </Button>
              </>}</>;
}
