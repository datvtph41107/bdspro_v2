import { sessionExpiredDialogCopy as copy } from '../../../../content/security/SessionExpiredDialog.js';
import React from 'react';
import { Button } from '../../../../components/ui/index.jsx';
import { sessionReasons } from '../../../../config/messages.js';
export default function SessionExpiredDialog({expired,signOut,signIn}) {
  return <div className="session-overlay"><section className="session-dialog" role="alertdialog" aria-modal="true" aria-labelledby="expired-title">
    <h3 id="expired-title">{copy.session_expired}</h3>
    <p>{sessionReasons[expired.reason] || sessionReasons.unknown_or_invalid}</p>
    <strong>{expired.user.displayName || expired.user.email}</strong><p>{expired.user.email}</p>
    <div className="dialog-actions"><Button type="button" variant="secondary" onClick={signOut}>{copy.sign_out}</Button><Button type="button" autoFocus variant="primary" onClick={signIn}>{copy.sign_in}</Button></div>
  </section></div>;
}
