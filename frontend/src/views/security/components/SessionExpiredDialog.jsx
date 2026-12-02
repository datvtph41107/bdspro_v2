import React from 'react';
import { Button } from '../../../components/ui/index.jsx';
import { sessionReasons } from '../../../config/messages.js';
export default function SessionExpiredDialog({expired,signOut,signIn}) {
  return <div className="session-overlay"><section className="session-dialog" role="alertdialog" aria-modal="true" aria-labelledby="expired-title">
    <h3 id="expired-title">Session Expired</h3>
    <p>{sessionReasons[expired.reason] || sessionReasons.unknown_or_invalid}</p>
    <strong>{expired.user.displayName || expired.user.email}</strong><p>{expired.user.email}</p>
    <div className="dialog-actions"><Button type="button" variant="secondary" onClick={signOut}>Sign Out</Button><Button type="button" autoFocus variant="primary" onClick={signIn}>Sign In</Button></div>
  </section></div>;
}
