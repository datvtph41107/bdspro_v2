import React, { useEffect, useRef, useState } from 'react';
import {Button, Input} from '../../components/ui/index.jsx';
import { mfaService } from '../../services/mfaService.js';
import { parseEnrollment, readRecoverySet } from '../../core/security/mfa-enrollment.js';
import RecoveryCodes from './components/RecoveryCodes.jsx';
import AuthenticatorQR from './components/AuthenticatorQR.jsx';

export default function MFAEnrollment({ sessionId, email, busy, now, perform, activated, back }) {
  const [step, setStep] = useState('password');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    if (!busy && step === 'setup' && pending && now >= pending.deadline) {
      setPending(null); setCode(''); setStep('expired');
    }
  }, [busy, step, pending, now]);

  function start(event) {
    event.preventDefault();
    void perform(async () => {
      try {
        const data = await mfaService.startMFAEnrollment({ currentPassword: password }, sessionId);
        const next = { ...parseEnrollment(data), uri: data.provisioningURI };
        if (mounted.current) { setPending(next); setStep('setup'); }
      } finally { if (mounted.current) setPassword(''); }
    });
  }
  function confirm(event) {
    event.preventDefault();
    if (!pending || Date.now() >= pending.deadline) return;
    void perform(async () => {
      try {
        const data = await mfaService.confirmMFAEnrollment({ generation: pending.generation, code }, sessionId);
        if (!mounted.current) return;
        const issued = readRecoverySet(data, 'mfa_enabled');
        setPending(null);
        setCodes(issued);
        setStep('recovery');
        activated();
      } catch (err) {
        // An interrupted confirmation may already have committed. Do not
        // infer failure, retry blindly or promise to recover the raw codes.
        if (mounted.current && !['invalid_mfa_code','try_later'].includes(err.message)) {
          setPending(null); setStep('review');
        }
        throw err;
      } finally { if (mounted.current) setCode(''); }
    });
  }
  function cancel() {
    if (!pending) { back(); return; }
    void perform(async () => {
      await mfaService.cancelMFAEnrollment({ generation: pending.generation }, sessionId);
      if (mounted.current) { setPending(null); setCode(''); back(); }
    });
  }

  if (step === 'password') return <form className="stack" onSubmit={start}>
    <p className="identity">{email}</p>
    <p>Verify your BDSPro password before creating a new authenticator setup.</p>
    <label>Current password<Input type="password" required autoComplete="current-password" value={password}
      disabled={busy} onChange={e => setPassword(e.target.value)} /></label>
    <Button type="submit" disabled={busy || !password}>Continue to setup</Button>
    <Button type="button" variant="link" disabled={busy} onClick={back}>Cancel setup</Button>
  </form>;

  if (step === 'setup' && pending) return <form className="stack" onSubmit={confirm}>
    <p>In your authenticator app, add a time-based account named BDSPro ({email}). Scan the QR or enter the setup key below manually.</p>
    <AuthenticatorQR uri={pending.uri} />
    <label>Setup key<Input type="text" value={pending.secret} readOnly autoComplete="off" spellCheck={false} /></label>
    <small>Time based, SHA-1, 6 digits, 30 seconds. This key is confidential.</small>
    <small>Setup expires in {Math.max(0,Math.ceil((pending.deadline-now)/1000))} seconds.</small>
    <label>Authenticator code<Input type="text" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
      disabled={busy} value={code} onChange={e => setCode(e.target.value.replace(/[^0-9]/g,''))} /></label>
    <Button type="submit" disabled={busy || code.length !== 6 || now >= pending.deadline}>Enable two-factor authentication</Button>
    <Button type="button" variant="secondary" disabled={busy} onClick={cancel}>Cancel setup</Button>
  </form>;

  if (step === 'recovery' && codes) return <RecoveryCodes codes={codes} busy={busy}
    message="Two-factor authentication is enabled. Other sessions have ended."
    done={() => { setCodes(null); back(); }} />;

  return <div className="stack">
    <p>{step === 'expired' ? 'Setup expired. Start a new setup from settings.' :
      'Confirmation could not be verified. Review the current MFA status before trying again. If activation committed but the response was lost, the original recovery codes cannot be displayed again.'}</p>
    <Button type="button" disabled={busy} onClick={back}>Review MFA settings</Button>
  </div>;
}
