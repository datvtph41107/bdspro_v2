import { formCopy as copy } from '../../../content/components/Form.js';
import React from 'react';
import { Button } from '../Button/Button.jsx';

// Native form semantics; no domain, security or HTTP knowledge.
export function Form({ submit, children, busy=false, disabled=false, action, variant='primary', back, after, ...props }) {
  return <form {...props} className="stack" onSubmit={submit}>
    {children}
    {action && <Button type="submit" variant={variant} disabled={busy || disabled}>{busy ? copy.ang_xu_ly : action}</Button>}
    {after}
    {back && <Button type="button" variant="link" disabled={busy} onClick={back}>{copy.quay_lai}</Button>}
  </form>;
}
