import { Anchor } from '../../../components/ui/Anchor/index.js';
import styles from './RegistrationCode.module.css';
import { formatCopy } from '../../../core/i18n/format.js';
import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import FactorField from '../../../components/security/FactorField/index.js';
import { factorIssue } from '../../../core/security/mfa-factor.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';
import { localMailbox } from '../../../config/runtime.js';
export default function RegistrationCode({challenge,now,code,setCode,busy,seconds,submit,checkRegistration,resend,startOver}) {
  const copy=useResources('auth', 'RegistrationCode');
  const resendExpired=!challenge||now>=challenge.until;
  const codeExpired=!challenge||now>=challenge.expiresAt;
  const validation=useResources('auth','validation');
  const form=useFormValidation({code},{code:value=>factorIssue('totp',value)});
  function handleSubmit(event){event.preventDefault();if(!busy&&!codeExpired&&Date.now()<challenge.expiresAt&&form.validate())return submit(event);}
  return <Form noValidate onSubmit={handleSubmit} className="stack" aria-busy={busy}>
    <div className="stack">
                <span className={styles.recipient}>{copy.we_have_sent_a_verification}<strong>{challenge?.email}</strong></span>
                {Number.isFinite(challenge?.expiresAt)&&<small>{now>=challenge.expiresAt?copy.code_and_link_expired_request:formatCopy(copy.expirationCountdown,{seconds:Math.ceil((challenge.expiresAt-now)/1000)})}{copy.server_verifies_the_actual_deadline}</small>}
                <FactorField factor="totp" name="code" label={copy.verificationCode} placeholder={copy.enter_6_digit_code} disabled={busy||codeExpired} value={code} onChange={setCode} error={validation[form.issue('code')]||''} onBlur={()=>form.touch('code')}/>
              </div>
    <FormActions submitLabel={copy.verify_account} busy={busy} disabled={codeExpired}>

    <Button variant="secondary" type="button" disabled={busy||!challenge} onClick={checkRegistration}>{copy.i_ve_verified_my_account}</Button>
    {resendExpired?<p role="status">{copy.resendWindowExpired}</p>:<p className={styles.resend}>{copy.didn_t_receive_the_email}<Button variant="link" type="button" disabled={busy || seconds > 0} onClick={resend}>{seconds > 0 ? formatCopy(copy.resendCountdown,{seconds}) : copy.resend_verification_code}</Button></p>}
    {localMailbox && <Anchor href="http://localhost:8025" target="_blank" rel="noreferrer">{copy.open_mailpit_local_development}</Anchor>}
    <Button variant="link" type="button" disabled={busy} onClick={startOver}>{copy.start_over}</Button>
    </FormActions>
  </Form>;
}
