import React, { useEffect, useRef, useState } from 'react';
import {Button, Input} from '../../components/ui/index.jsx';
import { mfaService } from '../../services/mfaService.js';
import { readRecoverySet } from '../../core/security/mfa-enrollment.js';
import RecoveryCodes from './components/RecoveryCodes.jsx';

// Both actions require a fresh password and existing factor. The backend
// decides validity and consumes the factor in the protected transaction.
export default function MFAManagement({ action, sessionId, email, busy, perform, regenerated, disabled, back }) {
  const [password, setPassword] = useState('');
  const [factor, setFactor] = useState('totp');
  const [code, setCode] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [codes, setCodes] = useState(null);
  const [review, setReview] = useState(false);
  const mounted = useRef(false);
  const retiring = action === 'disable';
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  function submit(event) {
    event.preventDefault();
    if (!confirmed || !password || !code) return;
    void perform(async () => {
      try {
        const request = { currentPassword: password, factor, code };
        if (retiring) {
          const data = await mfaService.disableMFA(request, sessionId);
          if (!mounted.current) return;
          if (data?.status !== 'mfa_disabled' || data.signInRequired !== true ||
              ['session','user','accessToken'].some(key => Object.hasOwn(data,key))) {
            throw new Error('unexpected_response');
          }
          disabled();
        } else {
          const data = await mfaService.regenerateRecoveryCodes(request, sessionId);
          if (!mounted.current) return;
          setCodes(readRecoverySet(data, 'recovery_codes_regenerated'));
          regenerated();
        }
      } catch (err) {
        // A network/response failure can follow a committed mutation.
        // Review server state instead of retrying a destructive action blindly.
        if (mounted.current && !['invalid_credentials','invalid_mfa_code','mfa_required','try_later'].includes(err.message)) {
          setReview(true);
        }
        throw err;
      } finally {
        if (mounted.current) { setPassword(''); setCode(''); }
      }
    });
  }

  if (codes) return <RecoveryCodes codes={codes} busy={busy}
    message="Recovery codes were replaced. Previous codes are invalid and other sessions have ended."
    done={() => { setCodes(null); back(); }} />;
  if (review) return <div className="stack">
    <p>The outcome could not be confirmed. Check your account security status before trying again. If recovery codes were replaced, the lost response cannot be displayed again.</p>
    <Button type="button" disabled={busy} onClick={back}>Review MFA settings</Button>
  </div>;

  return <form className="stack" onSubmit={submit}>
    <p className="identity">{email}</p>
    <p>{retiring
      ? 'Disabling two-factor authentication removes your authenticator and recovery codes and signs you out of every session.'
      : 'Generating a new recovery set invalidates all previous recovery codes and signs out your other sessions.'}</p>
    <label>Current password<Input required type="password" autoComplete="current-password" maxLength={256}
      disabled={busy} value={password} onChange={e => setPassword(e.target.value)} /></label>
    <label>{factor === 'totp' ? 'Authenticator code' : 'Recovery code'}
      <Input required type="text" autoComplete="one-time-code" inputMode={factor === 'totp' ? 'numeric' : 'text'}
        pattern={factor === 'totp' ? '[0-9]{6}' : undefined} maxLength={factor === 'totp' ? 6 : 32}
        disabled={busy} value={code} onChange={e => setCode(factor === 'totp' ? e.target.value.replace(/[^0-9]/g,'') : e.target.value)} />
    </label>
    <Button type="button" variant="secondary" disabled={busy} onClick={() => {setFactor(factor === 'totp' ? 'recovery' : 'totp'); setCode('');}}>
      {factor === 'totp' ? 'Use a recovery code' : 'Use authenticator code'}
    </Button>
    <label><Input type="checkbox" checked={confirmed} disabled={busy} onChange={e => setConfirmed(e.target.checked)} /> I understand the consequences</label>
    <Button type="submit" variant={retiring ? 'danger' : 'primary'}
      disabled={busy || !confirmed || !password || (factor === 'totp' ? code.length !== 6 : ![26,32].includes(code.length))}>
      {retiring ? 'Disable and sign out' : 'Generate new recovery codes'}
    </Button>
    <Button type="button" variant="link" disabled={busy} onClick={back}>Cancel</Button>
  </form>;
}
