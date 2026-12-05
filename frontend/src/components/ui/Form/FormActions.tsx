import type { MouseEventHandler, ReactNode } from 'react';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../Button/index.js';
import type { ButtonProps } from '../Button/Button.tsx';

export type FormActionsProps = {
    submitLabel: ReactNode;
    busy?: boolean;
    disabled?: boolean;
    variant?: ButtonProps['variant'];
    onBack?: MouseEventHandler<HTMLButtonElement>;
    children?: ReactNode;
};

// Composition only; the native Form owns submission.
export function FormActions({
    submitLabel,
    busy = false,
    disabled = false,
    variant = 'primary',
    onBack,
    children,
}: FormActionsProps) {
    const common = useResources($ => $.common);
    return (
        <>
            <Button type="submit" variant={variant} loading={busy} disabled={disabled}>
                {busy ? common.busy : submitLabel}
            </Button>
            {children}
            {onBack && (
                <Button type="button" variant="link" disabled={busy} onClick={onBack}>
                    {common.back}
                </Button>
            )}
        </>
    );
}
