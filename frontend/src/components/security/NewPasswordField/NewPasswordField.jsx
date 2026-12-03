import React, { useId, useState } from 'react';
import { useResources } from '../../../core/i18n/index.js';
import { newPasswordIssue } from '../../../core/security/password.js';
import { Button } from '../../ui/Button/index.js';
import { Input } from '../../ui/Input/index.js';
import styles from './NewPasswordField.module.css';

export default function NewPasswordField({ label, name, value, onChange, busy, reveal = false, error, showHint = true, onBlur }) {
  const id = useId();
  const resources = useResources();
  const copy = resources.security.NewPasswordField;
  const [visible, setVisible] = useState(false);
  const [touched, setTouched] = useState(false);
  const issue = newPasswordIssue(value);
  const controlled = error !== undefined;
  const feedback = controlled ? error : touched && issue ? copy[issue] : '';
  const describedBy = [showHint ? id+'-hint' : '', feedback ? id+'-error' : ''].filter(Boolean).join(' ') || undefined;
  return <div className={styles.field}>
    <div className={styles.heading}>
      <label htmlFor={id}>{label}</label>
      {reveal && <Button type="button" variant="link" disabled={busy} aria-controls={id}
        aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? resources.common.hide : resources.common.show}</Button>}
    </div>
    <Input id={id} name={name} type={visible ? 'text' : 'password'} required autoComplete="new-password"
      value={value} disabled={busy} aria-invalid={Boolean(feedback)} aria-describedby={describedBy}
      onChange={onChange} onBlur={event => { if (!controlled) setTouched(true); onBlur?.(event); }} onInvalid={() => { if (!controlled) setTouched(true); }}
      ref={node => { if (node) node.setCustomValidity(!controlled && issue ? copy[issue] : ''); }} />
    {showHint && <small id={id+'-hint'}>{copy.hint}</small>}
    {feedback && <span id={id+'-error'} className={styles.error} role="alert">{feedback}</span>}
  </div>;
}
