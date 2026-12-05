import type { ComponentPropsWithRef } from 'react';
import styles from './Input.module.css';

export function Textarea({ className = '', ...props }: ComponentPropsWithRef<'textarea'>) {
    return (
        <textarea
            {...props}
            className={['ui-input', styles.input, styles.textarea, className].filter(Boolean).join(' ')}
        />
    );
}
