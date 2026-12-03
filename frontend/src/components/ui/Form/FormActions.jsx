import React from 'react';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../Button/index.js';

// Composition only: the native Form owns submission, action URL and method.
// Extra controls remain explicit children between the submit and back buttons.
/** @param {{submitLabel: import('react').ReactNode, busy?: boolean, disabled?: boolean, variant?: import('../Button/Button.jsx').ButtonProps['variant'], onBack?: import('react').MouseEventHandler<HTMLButtonElement>, children?: import('react').ReactNode}} props */
export function FormActions({
  submitLabel, busy = false, disabled = false, variant = 'primary', onBack, children,
}) {
  const common = useResources('common');
  return <>
    <Button type="submit" variant={variant} loading={busy} disabled={disabled}>
      {busy ? common.busy : submitLabel}
    </Button>
    {children}
    {onBack && <Button type="button" variant="link" disabled={busy} onClick={onBack}>{common.back}</Button>}
  </>;
}
