import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button, Input } from '../../../components/ui/index.jsx';
export default function MFALogin({submit,mfaFactor,mfaCode,setMFACode,setMFAFactor,setFailure,busy,mfaLogin,now,navigate}) {
  const copy=useResources().auth.MFALogin;
  return <form onSubmit={submit} className="stack">
              <label>{mfaFactor === 'totp' ? copy.authenticator_code : copy.recovery_code}
                <Input required type="text" name="mfaCode" autoComplete="one-time-code"
                  inputMode={mfaFactor === 'totp' ? 'numeric' : 'text'}
                  pattern={mfaFactor === 'totp' ? '[0-9]{6}' : undefined}
                  maxLength={mfaFactor === 'totp' ? 6 : 32}
                  value={mfaCode} disabled={busy} onChange={e => setMFACode(mfaFactor === 'totp' ? e.target.value.replace(/[^0-9]/g, '') : e.target.value)} />
              </label>
              <small>{mfaFactor === 'totp' ? copy.enter_the_six_digit_code : copy.use_one_of_the_recovery}</small>
              <Button type="submit" disabled={busy || !mfaLogin || now >= mfaLogin.deadline || (mfaFactor === 'totp' ? mfaCode.length !== 6 : ![26,32].includes(mfaCode.length))}>{busy ? copy.verifying : copy.verify_and_sign_in}</Button>
              <Button type="button" variant="secondary" disabled={busy} onClick={() => { setMFAFactor(mfaFactor === 'totp' ? 'recovery' : 'totp'); setMFACode(''); setFailure(''); }}>{mfaFactor === 'totp' ? copy.use_a_recovery_code : copy.use_authenticator_code}</Button>
              <Button type="button" variant="link" disabled={busy} onClick={() => navigate('login')}>{copy.cancel_and_sign_in_again}</Button>
              <small>{copy.refreshing_or_leaving_this_page}</small>
            </form>;
}
