import type { ComponentPropsWithRef, ReactNode } from 'react';
import styles from './Button.module.css';

export type ButtonProps = ComponentPropsWithRef<'button'> & {
    variant?: 'primary' | 'secondary' | 'neutral' | 'outline' | 'danger' | 'destructive' | 'ghost' | 'link';
    size?: 'sm' | 'md' | 'lg' | 'icon';
    block?: boolean;
    layout?: 'default' | 'multiline';
    loading?: boolean;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
};

export function Button({
    variant = 'primary',
    size = 'md',
    block = false,
    layout = 'default',
    type = 'button',
    className = '',
    loading = false,
    disabled,
    leftIcon,
    rightIcon,
    children,
    ...props
}: ButtonProps) {
    return (
        <button
            {...props}
            type={type}
            className={['ui-button', styles.button, className].filter(Boolean).join(' ')}
            data-variant={variant}
            data-size={size}
            data-block={block}
            data-layout={layout}
            disabled={disabled || loading}
            aria-busy={loading ? true : props['aria-busy']}
        >
            {loading ? <span className={styles.spinner} aria-hidden="true" /> : leftIcon}
            {children}
            {rightIcon}
        </button>
    );
}
