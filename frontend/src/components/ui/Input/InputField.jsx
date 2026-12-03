import React, { useId } from 'react';
import { Input } from './Input.jsx';
import styles from './Input.module.css';

// Shared presentation only. The feature owns validation and translated copy.
export function InputField({ id, label, error = '', ...props }) {
  const generated = useId();
  const fieldId = id ?? generated;
  const describedBy = [props['aria-describedby'], error ? fieldId+'-error' : ''].filter(Boolean).join(' ') || undefined;
  return <div className={styles.field}>
    <label htmlFor={fieldId}>{label}</label>
    <Input {...props} id={fieldId} aria-invalid={Boolean(error)} aria-describedby={describedBy}/>
    {error && <span id={fieldId+'-error'} role="alert" className={styles.fieldError}>{error}</span>}
  </div>;
}
