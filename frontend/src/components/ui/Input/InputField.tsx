import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Input } from './Input.tsx';
import { Textarea } from './Textarea.tsx';
import { Select } from '../Select/index.js';
import styles from './Input.module.css';

type FieldPresentation = {
    label: ReactNode;
    error?: string;
    description?: ReactNode;
    labelAction?: ReactNode;
    counter?: ReactNode;
};

type NativeFieldProps =
    | ({ as?: 'input' } & ComponentPropsWithRef<'input'>)
    | ({ as: 'textarea' } & ComponentPropsWithRef<'textarea'>)
    | ({ as: 'select' } & ComponentPropsWithRef<'select'>);

export type InputFieldProps = FieldPresentation & NativeFieldProps;

type FieldAssociation = Pick<
    ComponentPropsWithRef<'input'>,
    'id' | 'aria-invalid' | 'aria-describedby'
>;

// Preserve each DOM element's own event, ref and native attribute contract.
function renderControl(control: NativeFieldProps, association: FieldAssociation) {
    switch (control.as) {
        case 'textarea': {
            const { as, ...native } = control;
            return <Textarea {...native} {...association} />;
        }
        case 'select': {
            const { as, ...native } = control;
            return <Select {...native} {...association} />;
        }
        default: {
            const { as, ...native } = control;
            return <Input {...native} {...association} />;
        }
    }
}

export function InputField({
    id,
    label,
    error = '',
    description,
    labelAction,
    counter,
    ...control
}: InputFieldProps) {
    const generated = useId();
    const fieldId = id ?? generated;
    const hasDescription = description != null && description !== false && description !== '';
    const hasCounter = counter != null && counter !== false && counter !== '';
    const externalDescription = control['aria-describedby'];
    let describedBy: string | undefined;

    if (externalDescription || hasDescription || hasCounter || error) {
        const ids = new Set(externalDescription?.split(/\s+/).filter(Boolean));
        if (hasDescription) ids.add(fieldId + '-description');
        if (hasCounter) ids.add(fieldId + '-counter');
        if (error) ids.add(fieldId + '-error');
        describedBy = [...ids].join(' ') || undefined;
    }

    const count = hasCounter ? <small id={fieldId + '-counter'}>{counter}</small> : null;
    const hint = hasDescription ? <small id={fieldId + '-description'}>{description}</small> : null;
    const heading = labelAction || (hasCounter && !hasDescription);

    return (
        <div className={styles.field}>
            {heading ? (
                <div className={styles.fieldHeading}>
                    <label htmlFor={fieldId}>{label}</label>
                    {labelAction}
                    {!hasDescription && count}
                </div>
            ) : <label htmlFor={fieldId}>{label}</label>}
            {hasDescription && hasCounter ? (
                <div className={styles.fieldHeading}>{hint}{count}</div>
            ) : hint}
            {renderControl(control, {
                id: fieldId,
                'aria-invalid': error ? true : control['aria-invalid'],
                'aria-describedby': describedBy,
            })}
            {error && <span id={fieldId + '-error'} role="alert" className={styles.fieldError}>{error}</span>}
        </div>
    );
}
