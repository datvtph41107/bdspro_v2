import styles from './AccountEmailField.module.css';
import { useResources } from '../../../../core/i18n/index.js';
import React, { useId } from 'react';
import { Button } from '../../../../components/ui/Button/index.js';
import { Input } from '../../../../components/ui/Input/index.js';

export default function AccountEmailField({label, type='email', autoComplete='email', email, onChange, fieldError, signIn, busy=false}) {
  const copy=useResources('auth', 'AccountEmailField');
  const id=useId();
  const conflict=fieldError==='email_already_exists';
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <Input id={id} name="email" required type={type} autoComplete={autoComplete} maxLength={254}
      disabled={busy} aria-invalid={conflict} aria-describedby={conflict?id+'-error':undefined} value={email} onChange={onChange}/>
    {conflict && <span id={id+'-error'} role="alert" className={styles.error}>{copy.there_s_already_an_account}<Button type="button" variant="link" disabled={busy} onClick={signIn}>{copy.sign_in}</Button>{copy.with_this_address}</span>}
  </div>;
}
