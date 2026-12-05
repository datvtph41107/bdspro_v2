import type { ComponentPropsWithRef } from 'react';
import styles from './Input.module.css';

export type InputProps = ComponentPropsWithRef<'input'>;
type ChoiceProps = Omit<InputProps, 'type'>;

export function Input({ className = '', type = 'text', ...props }: InputProps) {
    const choice = type === 'checkbox' || type === 'radio';
    return (
        <input
            {...props}
            type={type}
            className={[
                choice ? 'ui-choice' : 'ui-input',
                choice ? styles.choice : styles.input,
                className,
            ].filter(Boolean).join(' ')}
        />
    );
}

export function Checkbox(props: ChoiceProps) {
    return <Input {...props} type="checkbox" />;
}

export function Radio(props: ChoiceProps) {
    return <Input {...props} type="radio" />;
}
