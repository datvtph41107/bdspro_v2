import styles from './AccountEmailField.module.css';
import React, { useId } from 'react';
import { Input } from '../../../../components/ui/Input/index.js';

export default function AccountEmailField({label, type='email', autoComplete='email', email, onChange, onBlur, error='', busy=false}) {
  const id = useId();
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <Input id={id} name="email" required type={type} autoComplete={autoComplete}
      disabled={busy} aria-invalid={Boolean(error)} aria-describedby={error ? id+'-error' : undefined}
      value={email} onChange={onChange} onBlur={onBlur}/>
    {error && <span id={id+'-error'} role="alert" className={styles.error}>{error}</span>}
  </div>;
}
