import React, { useId } from 'react';
import { Input } from './Input.jsx';
import { Textarea } from './Textarea.jsx';
import { Select } from '../Select/index.js';
import styles from './Input.module.css';

const controls = { input: Input, textarea: Textarea, select: Select };

// Presentation only. Native control props (including ref) reach the DOM.
// Keep label, description and error association in one place.
export function InputField({
  as = 'input', id, label, error = '', description, labelAction,
  descriptionAfter = false, ...props
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  const Control = controls[as];
  const describedBy = [props['aria-describedby'], description ? fieldId+'-description' : '',
    error ? fieldId+'-error' : ''].filter(Boolean).join(' ') || undefined;
  const hint = description && <small id={fieldId+'-description'}>{description}</small>;
  return <div className={styles.field}>
    {labelAction ? <div className={styles.fieldHeading}>
      <label htmlFor={fieldId}>{label}</label>{labelAction}
    </div> : <label htmlFor={fieldId}>{label}</label>}
    {!descriptionAfter && hint}
    <Control {...props} id={fieldId} aria-invalid={error ? true : props['aria-invalid']}
      aria-describedby={describedBy}/>
    {descriptionAfter && hint}
    {error && <span id={fieldId+'-error'} role="alert" className={styles.fieldError}>{error}</span>}
  </div>;
}
