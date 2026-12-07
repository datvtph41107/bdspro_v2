import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { useAppSelector } from '~/redux/hooks.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback } from '~/layouts/PageFrame';
import { routePublic } from '~/config/routes.config.ts';
import { useDispatch } from 'react-redux';
import { setEmail } from '~/redux/slices/authentication.slice.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useAuthentication } from '~/app/authentication/context.ts';
import { Anchor } from '../../../components/ui/Anchor/index.js';
import styles from './RegistrationCode.module.css';
import { formatCopy, useResources } from '../../../core/i18n/index.js';
import React, { useEffect, useRef } from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import FactorField from '../../../components/security/FactorField/index.js';
import { factorIssue } from '../../../core/security/mfaFactor.ts';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';
import { localMailbox, localMailboxURL } from '../../../config/runtime.config.ts';
export default function RegistrationCode() {
  const content = useRef(null);
  useEffect(() => { content.current?.focus({ preventScroll: true }); }, []);
  const { navigate } = useNavigationActions();
  const busy = useAppSelector(selectBusy);
  const dispatch = useDispatch();
  const { registration, now, seconds } = useAuthentication();
  const { challenge, code, setCode, submitCode, check, resend } = registration;
  const copy=useResources($ => $.auth.RegistrationCode);
  const resendExpired=!challenge||now>=challenge.until;
  const codeExpired=!challenge||now>=challenge.expiresAt;

  const form=useFormValidation({code},{code:value=>factorIssue('totp',value)});
  function handleSubmit(event) {
    event.preventDefault();
    if (!busy && !codeExpired && Date.now() < challenge.expiresAt && form.validate()) {
      void submitCode();
    }
  }

  function startOver() {
    dispatch(setEmail(challenge?.email || ''));
    navigate(routePublic.signUp.id);
  }

  return <div ref={content} tabIndex={-1} data-registration-stage="code">
    <PageHeading title={copy.title} subtitle={copy.subtitle} resourceKey="auth.RegistrationCode"/>
    <PageFeedback/>
    <Form noValidate onSubmit={handleSubmit} className="stack" aria-busy={busy}>
    <div className="stack">
                <span className={styles.recipient}>{copy.we_have_sent_a_verification}<strong>{challenge?.email}</strong></span>
                {Number.isFinite(challenge?.expiresAt)&&<small>{now>=challenge.expiresAt?copy.code_and_link_expired_request:formatCopy(copy.expirationCountdown,{seconds:Math.ceil((challenge.expiresAt-now)/1000)})}{copy.server_verifies_the_actual_deadline}</small>}
                <FactorField factor="totp" label={copy.verificationCode} placeholder={copy.enter_6_digit_code} disabled={busy||codeExpired} onChange={setCode} {...form.field('code')}/>
              </div>
    <FormActions submitLabel={copy.verify_account} busy={busy} disabled={codeExpired}>

    <Button variant="secondary" type="button" disabled={busy||!challenge} onClick={check}>{copy.i_ve_verified_my_account}</Button>
    {resendExpired?<p role="status">{copy.resendWindowExpired}</p>:<p className={styles.resend}>{copy.didn_t_receive_the_email}<Button variant="link" type="button" disabled={busy || seconds > 0} onClick={resend}>{seconds > 0 ? formatCopy(copy.resendCountdown,{seconds}) : copy.resend_verification_code}</Button></p>}
    {localMailbox && <Anchor href={localMailboxURL} target="_blank" rel="noreferrer">{copy.open_mailpit_local_development}</Anchor>}
    <Button variant="link" type="button" disabled={busy} onClick={startOver}>{copy.start_over}</Button>
    </FormActions>
    </Form>
  </div>;
}
