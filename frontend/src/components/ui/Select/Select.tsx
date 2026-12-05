import type { ComponentPropsWithRef } from 'react';
import styles from '../Input/Input.module.css';

export function Select({ className = '', children, ...props }: ComponentPropsWithRef<'select'>) {
    return (
        <select {...props} className={['ui-input', styles.input, className].filter(Boolean).join(' ')}>
            {children}
        </select>
    );
}
