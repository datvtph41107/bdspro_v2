import React, { useId, useState } from 'react';
import { useResources } from '../../../core/i18n/index.js';
import { newPasswordIssue } from '../../../core/security/password.js';
import { Button } from '../../ui/Button/index.js';
import { Input } from '../../ui/Input/index.js';
import styles from './NewPasswordField.module.css';

export default function NewPasswordField({ label, name, value, onChange, busy, reveal = false }) {
  const id = useId();
  const resources = useResources();
  const copy = resources.security.NewPasswordField;
  const [visible, setVisible] = useState(false);
  const [touched, setTouched] = useState(false);
  const issue = newPasswordIssue(value);
  const showError = touched && Boolean(issue);
  return <div className={styles.field}>
    <div className={styles.heading}>
      <label htmlFor={id}>{label}</label>
      {reveal && <Button type="button" variant="link" disabled={busy} aria-controls={id}
        aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? resources.common.hide : resources.common.show}</Button>}
    </div>
    <Input id={id} name={name} type={visible ? 'text' : 'password'} required autoComplete="new-password"
      value={value} disabled={busy} aria-invalid={showError} aria-describedby={id+'-hint'+(showError?' '+id+'-error':'')}
      onChange={onChange} onBlur={() => setTouched(true)} onInvalid={() => setTouched(true)}
      ref={node => { if (node) node.setCustomValidity(issue ? copy[issue] : ''); }} />
    <small id={id+'-hint'}>{copy.hint}</small>
    {showError && <span id={id+'-error'} className={styles.error} role="alert">{copy[issue]}</span>}
  </div>;
}
