import React from 'react';
import { Button, Input, Form } from '../../components/ui/index.jsx';
import { localMailbox } from '../../config/runtime.js';
export default function RegistrationCode({challenge,now,code,setCode,busy,seconds,submit,checkRegistration,resend,startOver}) {
  return <Form submit={submit} busy={busy} action="Verify Account" after={<>
    <Button variant="secondary" type="button" disabled={busy} onClick={checkRegistration}>I've Verified My Account</Button>
    <p className="verification-resend">Didn't receive the email? <Button variant="link" type="button" disabled={busy || seconds > 0} onClick={resend}>{seconds > 0 ? 'Resend in ' + seconds + 's' : 'Resend verification code'}</Button></p>
    {localMailbox && <a href="http://localhost:8025" target="_blank" rel="noreferrer">Open Mailpit (local development)</a>}
    <Button variant="link" type="button" disabled={busy || seconds > 0} onClick={startOver}>Start over</Button>
  </>}>
    <label>Verification code
                <span className="verification-recipient">We have sent a verification code to <strong>{challenge?.email}</strong></span>
                {Number.isFinite(challenge?.expiresAt)&&<small>{now>=challenge.expiresAt?'Code and link expired. Request a new email.':'Code and link expire in '+Math.ceil((challenge.expiresAt-now)/1000)+'s.'} Server verifies the actual deadline.</small>}
                <Input required inputMode="numeric" autoComplete="one-time-code" placeholder="Enter 6 digit code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))} />
              </label>
  </Form>;
}
