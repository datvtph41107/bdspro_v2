import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React, { useEffect, useState } from 'react';
import { useSession } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { publishSessionChange } from '~/core/session/session-store.js';
import { Form } from '../../../components/ui/Form/index.js';
import { factorIssue } from '../../../core/security/mfa-factor.js';
import { useResources } from '../../../core/i18n/index.js';
import { useMountedRef } from '../../../hooks/useMountedRef.js';
import { useLocalClock } from '../../../hooks/useCountdown.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField } from '../../../components/ui/Input/index.js';
import FactorField from '../../../components/security/FactorField/index.js';
import { currentPasswordIssue } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { mfaService } from '../../../services/mfaService.js';
import RecoveryCodes from '../components/RecoveryCodes/index.js';
import AuthenticatorQR from '../components/AuthenticatorQR/index.js';


export default function MFAEnrollment() {
  const heading = usePageCopy();
  const { navigate } = useNavigation();
  const { selection, user } = useSession();
  const { verifyCandidates } = useSessionActions();
  const { busy, perform } = useOperation();
  const sessionId = selection.id;
  const email = user?.email || selection.user.email;
  function activated() { publishSessionChange(); void verifyCandidates(); }
  function back() { navigate(routePrivate.mfaSettings.id); }
  const copy=useResources($ => $.security.MFAEnrollment);
  const common = useResources($ => $.common);
  const [step, setStep] = useState('password');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState(null);
  // Only the setup step needs a live timer; no ticking on password/recovery.
  const { now } = useLocalClock(0, step === 'setup' && Boolean(pending));

  const passwordForm=useFormValidation({password},{password:currentPasswordIssue});
  const codeForm=useFormValidation({code},{code:value=>factorIssue('totp',value)});
  const mounted = useMountedRef();
  useEffect(() => {
    if (!busy && step === 'setup' && pending && now >= pending.deadline) {
      setPending(null); setCode(''); setStep('expired');
    }
  }, [busy, step, pending, now]);

  function start(event) {
    event.preventDefault();
    if(busy||!passwordForm.validate())return;
    void perform(async () => {
      try {
        const next = await mfaService.startMFAEnrollment({ currentPassword: password }, sessionId);
        if (mounted.current) { setPending(next); setStep('setup'); }
      } finally { if (mounted.current) {setPassword('');passwordForm.reset();} }
    });
  }
  function confirm(event) {
    event.preventDefault();
    if (busy || !pending || Date.now() >= pending.deadline || !codeForm.validate()) return;
    void perform(async () => {
      try {
        const issued = await mfaService.confirmMFAEnrollment({ generation: pending.generation, code }, sessionId);
        if (!mounted.current) return;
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
      } finally { if (mounted.current) {setCode('');codeForm.reset();} }
    });
  }
  function cancel() {
    if(busy)return;
    if (!pending) { back(); return; }
    void perform(async () => {
      await mfaService.cancelMFAEnrollment({ generation: pending.generation }, sessionId);
      if (mounted.current) { setPending(null); setCode(''); back(); }
    });
  }

  let screen;
  if (step === 'password') screen = <Form noValidate className="stack" aria-busy={busy} onSubmit={start}>
    <p className="identity">{email}</p>
    <p>{copy.verify_your_bdspro_password_before}</p>
    <InputField label={common.currentPassword} name="password" type="password" required autoComplete="current-password" value={password}
      disabled={busy} {...passwordForm.field('password', e=>setPassword(e.target.value))}/>
    <Button type="submit" disabled={busy}>{copy.continue_to_setup}</Button>
    <Button type="button" variant="link" disabled={busy} onClick={back}>{copy.cancel_setup}</Button>
  </Form>;

  else if (step === 'setup' && pending) screen = <Form noValidate className="stack" aria-busy={busy} onSubmit={confirm}>
    <p>{copy.in_your_authenticator_app_add}{email}{copy.scan_the_qr_or_enter}</p>
    <AuthenticatorQR uri={pending.uri} />
    <InputField label={copy.setup_key} type="text" value={pending.secret} readOnly autoComplete="off" spellCheck={false}/>
    <small>{copy.time_based_sha_1_6}</small>
    <small>{copy.setup_expires_in}{Math.max(0,Math.ceil((pending.deadline-now)/1000))}{copy.seconds}</small>
    <FactorField factor="totp" label={copy.authenticator_code} name="code" disabled={busy} value={code} onChange={setCode}
      {...codeForm.field('code')}/>
    <Button type="submit" disabled={busy || now >= pending.deadline}>{copy.enable_two_factor_authentication}</Button>
    <Button type="button" variant="secondary" disabled={busy} onClick={cancel}>{copy.cancel_setup}</Button>
  </Form>;

  else if (step === 'recovery' && codes) screen = <RecoveryCodes codes={codes} busy={busy}
    message={copy.enabledMessage}
    done={() => { setCodes(null); back(); }} />;

  else screen = <div className="stack">
    <p>{step === 'expired' ? copy.setup_expired_start_a_new :
      copy.confirmation_could_not_be_verified}</p>
    <Button type="button" disabled={busy} onClick={back}>{copy.review_mfa_settings}</Button>
  </div>;

  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    {screen}
  </>;
}
