import React from 'react';
import styles from './Input.module.css';

/** @param {import('react').ComponentPropsWithRef<'textarea'>} props */
export function Textarea({ className = '', ...props }) {
  return <textarea {...props}
    className={['ui-input', styles.input, styles.textarea, className].filter(Boolean).join(' ')}/>;
}
