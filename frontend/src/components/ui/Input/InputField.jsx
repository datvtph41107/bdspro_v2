import React, { useId } from 'react';
import { Input } from './Input.jsx';
import { Textarea } from './Textarea.jsx';
import { Select } from '../Select/index.js';
import styles from './Input.module.css';

const controls = { input: Input, textarea: Textarea, select: Select };

/**
 * @typedef {{
 *   label: import('react').ReactNode,
 *   error?: string,
 *   description?: import('react').ReactNode,
 *   labelAction?: import('react').ReactNode,
 *   counter?: import('react').ReactNode
 * }} FieldPresentation
 * @typedef {FieldPresentation & (
 *   ({as?: 'input'} & import('react').ComponentPropsWithRef<'input'>) |
 *   ({as: 'textarea'} & import('react').ComponentPropsWithRef<'textarea'>) |
 *   ({as: 'select'} & import('react').ComponentPropsWithRef<'select'>)
 * )} InputFieldProps
 */

// Presentation only. Native control props (including ref) reach the DOM.
// Keep label, description and error association in one place.
/** @param {InputFieldProps} props */
export function InputField({
  as = 'input', id, label, error = '', description, labelAction, counter,
  ...props
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  const Control = controls[as];
  const hasDescription = description != null && description !== false && description !== '';
  const hasCounter = counter != null && counter !== false && counter !== '';
  const describedBy = [...new Set([
    ...(props['aria-describedby'] || '').split(/\s+/).filter(Boolean),
    ...(hasDescription ? [fieldId+'-description'] : []),
    ...(hasCounter ? [fieldId+'-counter'] : []),
    ...(error ? [fieldId+'-error'] : []),
  ])].join(' ') || undefined;
  const count = hasCounter ? <small id={fieldId+'-counter'}>{counter}</small> : null;
  const hint = hasDescription ? <small id={fieldId+'-description'}>{description}</small> : null;
  const heading = labelAction || (hasCounter && !hasDescription);
  return <div className={styles.field}>
    {heading ? <div className={styles.fieldHeading}>
      <label htmlFor={fieldId}>{label}</label>{labelAction}{!hasDescription && count}
    </div> : <label htmlFor={fieldId}>{label}</label>}
    {hasDescription && hasCounter ? <div className={styles.fieldHeading}>{hint}{count}</div> : hint}
    <Control {...props} id={fieldId} aria-invalid={error ? true : props['aria-invalid']}
      aria-describedby={describedBy}/>
    {error && <span id={fieldId+'-error'} role="alert" className={styles.fieldError}>{error}</span>}
  </div>;
}
