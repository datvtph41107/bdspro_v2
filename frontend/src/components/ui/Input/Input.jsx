import React from 'react';
import styles from './Input.module.css';

/** @param {import('react').ComponentPropsWithRef<'input'>} props */
export function Input({ className = '', type = 'text', ...props }) {
  const choice = type === 'checkbox' || type === 'radio';
  return <input {...props} type={type}
    className={[choice ? 'ui-choice' : 'ui-input', choice ? styles.choice : styles.input, className].filter(Boolean).join(' ')}/>;
}

/** @param {Omit<import('react').ComponentPropsWithRef<'input'>, 'type'>} props */
export function Checkbox(props) {
  return <Input {...props} type="checkbox"/>;
}

/** @param {Omit<import('react').ComponentPropsWithRef<'input'>, 'type'>} props */
export function Radio(props) {
  return <Input {...props} type="radio"/>;
}
