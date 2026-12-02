import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../Button/Button.jsx';

// Native form semantics; no domain, security or HTTP knowledge.
export function Form({ submit, children, busy=false, disabled=false, action, variant='primary', back, after, ...props }) {
  const {common}=useResources();
  return <form {...props} className={['stack',props.className].filter(Boolean).join(' ')} onSubmit={submit} aria-busy={busy}>
    {children}
    {action && <Button type="submit" variant={variant} disabled={busy || disabled}>{busy ? common.busy : action}</Button>}
    {after}
    {back && <Button type="button" variant="link" disabled={busy} onClick={back}>{common.back}</Button>}
  </form>;
}
