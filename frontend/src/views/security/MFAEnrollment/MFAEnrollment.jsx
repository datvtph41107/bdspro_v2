import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.ts';
import React, { useEffect, useState } from 'react';
import { useAppDispatch, useSession } from '~/redux/hooks.ts';
import { baseApi } from '~/redux/api/baseApi.ts';
import { isMutationOutcomeUnknown } from '~/core/http/error.ts';
import { useAccountScope } from '~/hooks/useAccountScope.ts';
import { staleOperation } from '~/hooks/useAction.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useSessionActions, useOperation } from '~/app/context.js';
import { publishSessionChange } from '~/core/session/sessionStorage.ts';
import { Form } from '../../../components/ui/Form/index.js';
import { factorIssue } from '../../../core/security/mfaFactor.ts';
import { useResources } from '../../../core/i18n/index.js';
import { useLocalClock } from '../../../hooks/useCountdown.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField } from '../../../components/ui/Input/index.js';
import FactorField from '../../../components/security/FactorField/index.js';
import { currentPasswordRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { mfaService } from '../../../services/mfaService.ts';
import RecoveryCodes from '../components/RecoveryCodes/index.js';
import AuthenticatorQR from '../components/AuthenticatorQR/index.js';


export default function MFAEnrollment() {
  const heading = usePageCopy();
  const { navigate } = useNavigationActions();
  const { selection, user } = useSession();
  const { verifyCandidates } = useSessionActions();
  const { busy, perform } = useOperation();
  const sessionId = selection.id;
  const dispatch = useAppDispatch();
  const { current } = useAccountScope();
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

  const passwordForm=useFormValidation({password},currentPasswordRules);
  const codeForm=useFormValidation({code},{code:value=>factorIssue('totp',value)});
  useEffect(() => {
    if (!busy && step === 'setup' && pending && now >= pending.deadline) {
      setPending(null); setCode(''); setStep('expired');
    }
  }, [busy, step, pending, now]);

  function start(event) {
    event.preventDefault();
    if(!current()||busy||!passwordForm.validate())return;
    void perform(async () => {
      try {
        const next = await mfaService.startMFAEnrollment({ currentPassword: password }, sessionId);
        if (current()) { setPending(next); setStep('setup'); }
      } finally { if (current()) {setPassword('');passwordForm.reset();} }
    }, undefined, { isCurrent: current });
  }
  function confirm(event) {
    event.preventDefault();
    if (!current() || busy || !pending || Date.now() >= pending.deadline || !codeForm.validate()) return;
    void perform(async () => {
      let sessionsMayHaveChanged = false;
      try {
        const issued = await mfaService.confirmMFAEnrollment({ generation: pending.generation, code }, sessionId);
        sessionsMayHaveChanged = true;
        // Activation revokes other sessions even if this visit has ended.
        activated();
        if (!current()) return staleOperation;
        setPending(null);
        setCodes(issued);
        setStep('recovery');
      } catch (err) {
        sessionsMayHaveChanged ||= isMutationOutcomeUnknown(err);
        // An interrupted confirmation may already have committed. Do not
        // infer failure, retry blindly or promise to recover the raw codes.
        if (current() && !['invalid_mfa_code','try_later'].includes(err.message)) {
          setPending(null); setStep('review');
        }
        throw err;
      } finally {
        dispatch(baseApi.util.invalidateTags([
          { type: 'MFAStatus', id: sessionId },
          ...(sessionsMayHaveChanged ? [{ type: 'Sessions', id: sessionId }] : []),
        ]));
        if (current()) {setCode('');codeForm.reset();}
      }
    }, undefined, { isCurrent: current });
  }
  function cancel() {
    if(!current()||busy)return;
    if (!pending) { back(); return; }
    void perform(async () => {
      await mfaService.cancelMFAEnrollment({ generation: pending.generation }, sessionId);
      if (current()) { setPending(null); setCode(''); back(); }
    }, undefined, { isCurrent: current });
  }

  let screen;
  if (step === 'password') screen = <Form noValidate className="stack" aria-busy={busy} onSubmit={start}>
    <p className="identity">{email}</p>
    <p>{copy.verify_your_bdspro_password_before}</p>
    <InputField label={common.currentPassword} type="password" required autoComplete="current-password"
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
    <FactorField factor="totp" label={copy.authenticator_code} disabled={busy} onChange={setCode}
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
