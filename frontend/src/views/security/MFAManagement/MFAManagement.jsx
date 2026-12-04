import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React, { useState } from 'react';
import { useSession } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { publishSessionChange } from '~/core/session/session-store.js';
import { Form } from '../../../components/ui/Form/index.js';
import { factorIssue } from '../../../core/security/mfa-factor.js';
import { useResources } from '../../../core/i18n/index.js';
import { useMountedRef } from '../../../hooks/useMountedRef.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import FactorField, { FactorSwitch } from '../../../components/security/FactorField/index.js';
import { currentPasswordIssue } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { mfaService } from '../../../services/mfaService.js';
import RecoveryCodes from '../components/RecoveryCodes/index.js';

// Both actions require a fresh password and existing factor. The backend
// decides validity and consumes the factor in the protected transaction.

export default function MFAManagement() {
  const heading = usePageCopy();
  const { page, navigate } = useNavigation();
  const { selection, user } = useSession();
  const { verifyCandidates, afterMFADisabled } = useSessionActions();
  const { busy, perform } = useOperation();
  const sessionId = selection.id;
  const email = user?.email || selection.user.email;
  const retiring = page === routePrivate.mfaDisable.id;
  function regenerated() { publishSessionChange(); void verifyCandidates(); }
  function back() { navigate(routePrivate.mfaSettings.id); }
  const copy=useResources($ => $.security.MFAManagement);
  const common = useResources($ => $.common);
  const [password, setPassword] = useState('');
  const [factor, setFactor] = useState('totp');
  const [code, setCode] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [codes, setCodes] = useState(null);
  const [review, setReview] = useState(false);

  const passwordForm=useFormValidation({password},{password:currentPasswordIssue});
  const codeForm=useFormValidation({code},{code:value=>factorIssue(factor,value)});
  const mounted = useMountedRef();

  function submit(event) {
    event.preventDefault();
    if (busy || !confirmed) return;
    const validPassword=passwordForm.validate(),validCode=codeForm.validate();
    if (!validPassword || !validCode) return;
    void perform(async () => {
      try {
        const request = { currentPassword: password, factor, code };
        if (retiring) {
          await mfaService.disableMFA(request, sessionId);
          if (!mounted.current) return;
          await afterMFADisabled(selection);
        } else {
          const issued = await mfaService.regenerateRecoveryCodes(request, sessionId);
          if (!mounted.current) return;
          setCodes(issued);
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
        if (mounted.current) { setPassword(''); setCode(''); passwordForm.reset(); codeForm.reset(); }
      }
    });
  }

  let screen;
  if (codes) screen = <RecoveryCodes codes={codes} busy={busy}
    message={copy.replacedMessage}
    done={() => { setCodes(null); back(); }} />;
  else if (review) screen = <div className="stack">
    <p>{copy.the_outcome_could_not_be}</p>
    <Button type="button" disabled={busy} onClick={back}>{copy.review_mfa_settings}</Button>
  </div>;

  else screen = <Form noValidate className="stack" aria-busy={busy} onSubmit={submit}>
    <p className="identity">{email}</p>
    <p>{retiring
      ? copy.disabling_two_factor_authentication_removes
      : copy.generating_a_new_recovery_set}</p>
    <InputField label={common.currentPassword} name="password" required type="password" autoComplete="current-password"
      disabled={busy} value={password} {...passwordForm.field('password', e=>setPassword(e.target.value))}/>
    <FactorField factor={factor} name="code" disabled={busy} value={code} onChange={setCode}
      {...codeForm.field('code')}/>
    <FactorSwitch factor={factor} disabled={busy} onChange={next=>{setFactor(next);setCode('');codeForm.reset()}}/>
    <label><Checkbox checked={confirmed} disabled={busy} onChange={e => setConfirmed(e.target.checked)} />{copy.i_understand_the_consequences}</label>
    <Button type="submit" variant={retiring ? 'danger' : 'primary'}
      disabled={busy || !confirmed}>
      {retiring ? copy.disable_and_sign_out : copy.generate_new_recovery_codes}
    </Button>
    <Button type="button" variant="link" disabled={busy} onClick={back}>{copy.cancel}</Button>
  </Form>;

  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    {screen}
  </>;
}
