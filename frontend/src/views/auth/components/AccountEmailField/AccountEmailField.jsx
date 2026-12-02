import styles from './AccountEmailField.module.css';
import { useResources } from '../../../../core/i18n/index.js';
import React from 'react';
import { Button, Input } from '../../../../components/ui/index.jsx';

export default function AccountEmailField({label, type='email', autoComplete='email', email, onChange, fieldError, signIn}) {
  const copy=useResources().auth.AccountEmailField;
  return <label>{label}
    <Input name="email" required type={type} autoComplete={autoComplete} aria-invalid={fieldError === 'email_already_exists'} value={email} onChange={onChange} />
    {fieldError === 'email_already_exists' && <span className={styles.error}>{copy.there_s_already_an_account}<Button type="button" variant="link" onClick={signIn}>{copy.sign_in}</Button>{copy.with_this_address}</span>}
  </label>;
}
