import styles from './RegistrationCode.module.css';
import { formatCopy } from '../../../core/i18n/format.js';
import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Input } from '../../../components/ui/Input/index.js';
import { Form } from '../../../components/ui/Form/index.js';
import { localMailbox } from '../../../config/runtime.js';
export default function RegistrationCode({challenge,now,code,setCode,busy,seconds,submit,checkRegistration,resend,startOver}) {
  const copy=useResources('auth', 'RegistrationCode');
  const resendExpired=!challenge||now>=challenge.until;
  const codeExpired=!challenge||now>=challenge.expiresAt;
  return <Form submit={submit} busy={busy} disabled={codeExpired||!/^[0-9]{6}$/.test(code)} action={copy.verify_account} after={<>
    <Button variant="secondary" type="button" disabled={busy||!challenge} onClick={checkRegistration}>{copy.i_ve_verified_my_account}</Button>
    {resendExpired?<p role="status">{copy.resendWindowExpired}</p>:<p className={styles.resend}>{copy.didn_t_receive_the_email}<Button variant="link" type="button" disabled={busy || seconds > 0} onClick={resend}>{seconds > 0 ? formatCopy(copy.resendCountdown,{seconds}) : copy.resend_verification_code}</Button></p>}
    {localMailbox && <a href="http://localhost:8025" target="_blank" rel="noreferrer">{copy.open_mailpit_local_development}</a>}
    <Button variant="link" type="button" disabled={busy} onClick={startOver}>{copy.start_over}</Button>
  </>}>
    <label>{copy.verificationCode}
                <span className={styles.recipient}>{copy.we_have_sent_a_verification}<strong>{challenge?.email}</strong></span>
                {Number.isFinite(challenge?.expiresAt)&&<small>{now>=challenge.expiresAt?copy.code_and_link_expired_request:formatCopy(copy.expirationCountdown,{seconds:Math.ceil((challenge.expiresAt-now)/1000)})}{copy.server_verifies_the_actual_deadline}</small>}
                <Input required inputMode="numeric" autoComplete="one-time-code" placeholder={copy.enter_6_digit_code} pattern="[0-9]{6}" maxLength={6} disabled={busy||codeExpired} value={code} onChange={e => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))} />
              </label>
  </Form>;
}
