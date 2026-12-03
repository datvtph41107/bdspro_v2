import React, { useId } from 'react';
import { Input } from './Input.jsx';
import { Textarea } from './Textarea.jsx';
import styles from './Input.module.css';

// Shared presentation only. The feature owns validation and translated copy.
export function InputField({ id, label, error = '', description, multiline = false, ...props }) {
  const generated = useId();
  const fieldId = id ?? generated;
  const Control = multiline ? Textarea : Input;
  const describedBy = [props['aria-describedby'], description ? fieldId+'-description' : '', error ? fieldId+'-error' : ''].filter(Boolean).join(' ') || undefined;
  return <div className={styles.field}>
    <label htmlFor={fieldId}>{label}</label>
    {description && <small id={fieldId+'-description'}>{description}</small>}
    <Control {...props} id={fieldId} aria-invalid={Boolean(error)} aria-describedby={describedBy}/>
    {error && <span id={fieldId+'-error'} role="alert" className={styles.fieldError}>{error}</span>}
  </div>;
}
