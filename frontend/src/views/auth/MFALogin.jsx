import React from 'react';
import { Button, Input } from '../../components/ui/index.jsx';
export default function MFALogin({submit,mfaFactor,mfaCode,setMFACode,setMFAFactor,setFailure,busy,mfaLogin,now,navigate}) {
  return <form onSubmit={submit} className="stack">
              <label>{mfaFactor === 'totp' ? 'Authenticator code' : 'Recovery code'}
                <Input required type="text" name="mfaCode" autoComplete="one-time-code"
                  inputMode={mfaFactor === 'totp' ? 'numeric' : 'text'}
                  pattern={mfaFactor === 'totp' ? '[0-9]{6}' : undefined}
                  maxLength={mfaFactor === 'totp' ? 6 : 32}
                  value={mfaCode} disabled={busy} onChange={e => setMFACode(mfaFactor === 'totp' ? e.target.value.replace(/[^0-9]/g, '') : e.target.value)} />
              </label>
              <small>{mfaFactor === 'totp' ? 'Enter the six-digit code from your authenticator app.' : 'Use one of the recovery codes you saved when setting up MFA.'}</small>
              <Button type="submit" disabled={busy || !mfaLogin || now >= mfaLogin.deadline || (mfaFactor === 'totp' ? mfaCode.length !== 6 : ![26,32].includes(mfaCode.length))}>{busy ? 'Verifying…' : 'Verify and sign in'}</Button>
              <Button type="button" variant="secondary" disabled={busy} onClick={() => { setMFAFactor(mfaFactor === 'totp' ? 'recovery' : 'totp'); setMFACode(''); setFailure(''); }}>{mfaFactor === 'totp' ? 'Use a recovery code' : 'Use authenticator code'}</Button>
              <Button type="button" variant="link" disabled={busy} onClick={() => navigate('login')}>Cancel and sign in again</Button>
              <small>Refreshing or leaving this page ends this local verification attempt. Start sign-in again if the proof expires.</small>
            </form>;
}
