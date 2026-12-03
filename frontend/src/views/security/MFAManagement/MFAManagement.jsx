import { Form } from '../../../components/ui/Form/index.js';
import { factorIssue } from '../../../core/security/mfa-factor.js';
import { useResources } from '../../../core/i18n/index.js';
import React, { useEffect, useRef, useState } from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Checkbox } from '../../../components/ui/Input/index.js';
import FactorField from '../../../components/security/FactorField/index.js';
import { currentPasswordIssue } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { mfaService } from '../../../services/mfaService.js';
import RecoveryCodes from '../components/RecoveryCodes/index.js';

// Both actions require a fresh password and existing factor. The backend
// decides validity and consumes the factor in the protected transaction.
export default function MFAManagement({ action, sessionId, email, busy, perform, regenerated, disabled, back }) {
  const copy=useResources('security', 'MFAManagement');
  const [password, setPassword] = useState('');
  const [factor, setFactor] = useState('totp');
  const [code, setCode] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [codes, setCodes] = useState(null);
  const [review, setReview] = useState(false);
  const validation=useResources('auth','validation');
  const passwordForm=useFormValidation({password},{password:currentPasswordIssue});
  const codeForm=useFormValidation({code},{code:value=>factorIssue(factor,value)});
  const mounted = useRef(false);
  const retiring = action === 'disable';
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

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
          await disabled();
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
        if (mounted.current) { setPassword(''); setCode(''); }
      }
    });
  }

  if (codes) return <RecoveryCodes codes={codes} busy={busy}
    message={copy.replacedMessage}
    done={() => { setCodes(null); back(); }} />;
  if (review) return <div className="stack">
    <p>{copy.the_outcome_could_not_be}</p>
    <Button type="button" disabled={busy} onClick={back}>{copy.review_mfa_settings}</Button>
  </div>;

  return <Form noValidate className="stack" aria-busy={busy} onSubmit={submit}>
    <p className="identity">{email}</p>
    <p>{retiring
      ? copy.disabling_two_factor_authentication_removes
      : copy.generating_a_new_recovery_set}</p>
    <InputField label={copy.current_password} name="password" required type="password" autoComplete="current-password"
      disabled={busy} value={password} onChange={e=>setPassword(e.target.value)} error={validation[passwordForm.issue('password')]||''} onBlur={()=>passwordForm.touch('password')}/>
    <FactorField factor={factor} name="code" label={factor==='totp'?copy.authenticator_code:copy.recovery_code} disabled={busy} value={code} onChange={setCode}
      error={validation[codeForm.issue('code')]||''} onBlur={()=>codeForm.touch('code')}/>
    <Button type="button" variant="secondary" disabled={busy} onClick={() => {setFactor(factor === 'totp' ? 'recovery' : 'totp'); setCode('');codeForm.reset();}}>
      {factor === 'totp' ? copy.use_a_recovery_code : copy.use_authenticator_code}
    </Button>
    <label><Checkbox checked={confirmed} disabled={busy} onChange={e => setConfirmed(e.target.checked)} />{copy.i_understand_the_consequences}</label>
    <Button type="submit" variant={retiring ? 'danger' : 'primary'}
      disabled={busy || !confirmed}>
      {retiring ? copy.disable_and_sign_out : copy.generate_new_recovery_codes}
    </Button>
    <Button type="button" variant="link" disabled={busy} onClick={back}>{copy.cancel}</Button>
  </Form>;
}
