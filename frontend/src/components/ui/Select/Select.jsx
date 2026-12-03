import React from 'react';
import styles from '../Input/Input.module.css';

/** @param {import('react').ComponentPropsWithRef<'select'>} props */
export function Select({ className = '', children, ...props }) {
  return <select {...props}
    className={['ui-input', styles.input, className].filter(Boolean).join(' ')}>{children}</select>;
}
