import React from 'react';
import styles from './Button.module.css';

/**
 * @typedef {import('react').ComponentPropsWithRef<'button'> & {
 *   variant?: 'primary'|'secondary'|'neutral'|'outline'|'danger'|'destructive'|'ghost'|'link',
 *   size?: 'sm'|'md'|'lg'|'icon',
 *   block?: boolean,
 *   layout?: 'default'|'multiline',
 *   loading?: boolean,
 *   leftIcon?: import('react').ReactNode,
 *   rightIcon?: import('react').ReactNode
 * }} ButtonProps
 */

/** @param {ButtonProps} props */
export function Button({
  variant = 'primary', size = 'md', block = false, layout = 'default',
  type = 'button', className = '', loading = false, disabled,
  leftIcon, rightIcon, children, ...props
}) {
  return <button {...props} type={type}
    className={['ui-button', styles.button, className].filter(Boolean).join(' ')}
    data-variant={variant} data-size={size} data-block={block} data-layout={layout}
    disabled={disabled || loading} aria-busy={loading ? true : props['aria-busy']}>
    {loading ? <span className={styles.spinner} aria-hidden="true"/> : leftIcon}
    {children}
    {rightIcon}
  </button>;
}
