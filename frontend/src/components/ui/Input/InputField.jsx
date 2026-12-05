import React, { useId } from 'react';
import { Input } from './Input.tsx';
import { Textarea } from './Textarea.tsx';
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
  // The usual field without a hint/error needs no ID collection.
  const externalDescription = props['aria-describedby'];
  let describedBy;
  if (externalDescription || hasDescription || hasCounter || error) {
    const ids = new Set(externalDescription?.split(/\s+/).filter(Boolean));
    if (hasDescription) ids.add(fieldId+'-description');
    if (hasCounter) ids.add(fieldId+'-counter');
    if (error) ids.add(fieldId+'-error');
    describedBy = [...ids].join(' ') || undefined;
  }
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
