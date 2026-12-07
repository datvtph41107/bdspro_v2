import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.ts';
import React, { useState } from 'react';
import { useAppDispatch, useSession } from '~/redux/hooks.ts';
import { baseApi } from '~/redux/api/baseApi.ts';
import { isMutationOutcomeUnknown } from '~/core/http/error.ts';
import { useNavigation } from '~/routes/navigation.context.ts';
import { useSessionActions, useOperation } from '~/app/context.js';
import { publishSessionChange } from '~/core/session/sessionStorage.ts';
import { Form } from '../../../components/ui/Form/index.js';
import { factorIssue } from '../../../core/security/mfaFactor.ts';
import { useResources } from '../../../core/i18n/index.js';
import { useAccountScope } from '~/hooks/useAccountScope.ts';
import { staleOperation } from '~/hooks/useAction.ts';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import FactorField, { FactorSwitch } from '../../../components/security/FactorField/index.js';
import { currentPasswordRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { mfaService } from '../../../services/mfaService.ts';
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
  const dispatch = useAppDispatch();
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

  const passwordForm=useFormValidation({password},currentPasswordRules);
  const codeForm=useFormValidation({code},{code:value=>factorIssue(factor,value)});
  const { current } = useAccountScope();

  function submit(event) {
    event.preventDefault();
    if (!current() || busy || !confirmed) return;
    const validPassword=passwordForm.validate(),validCode=codeForm.validate();
    if (!validPassword || !validCode) return;
    void perform(async () => {
      let sessionsMayHaveChanged = false;
      try {
        const request = { currentPassword: password, factor, code };
        if (retiring) {
          await mfaService.disableMFA(request, sessionId);
          sessionsMayHaveChanged = true;
          await afterMFADisabled(selection, current);
        } else {
          const issued = await mfaService.regenerateRecoveryCodes(request, sessionId);
          sessionsMayHaveChanged = true;
          regenerated();
          if (!current()) return staleOperation;
          setCodes(issued);
        }
      } catch (err) {
        sessionsMayHaveChanged ||= isMutationOutcomeUnknown(err);
        // A network/response failure can follow a committed mutation.
        // Review server state instead of retrying a destructive action blindly.
        if (current() && !['invalid_credentials','invalid_mfa_code','mfa_required','try_later'].includes(err.message)) {
          setReview(true);
        }
        throw err;
      } finally {
        dispatch(baseApi.util.invalidateTags([
          { type: 'MFAStatus', id: sessionId },
          ...(sessionsMayHaveChanged ? [{ type: 'Sessions', id: sessionId }] : []),
        ]));
        if (current()) { setPassword(''); setCode(''); passwordForm.reset(); codeForm.reset(); }
      }
    }, undefined, { isCurrent: current });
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
    <InputField label={common.currentPassword} required type="password" autoComplete="current-password"
      disabled={busy} {...passwordForm.field('password', e=>setPassword(e.target.value))}/>
    <FactorField factor={factor} disabled={busy} onChange={setCode}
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
