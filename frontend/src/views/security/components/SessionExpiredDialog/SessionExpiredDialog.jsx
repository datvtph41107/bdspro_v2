import styles from './SessionExpiredDialog.module.css';
import { useResources } from '../../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../../../components/ui/index.jsx';
export default function SessionExpiredDialog({expired,signOut,signIn}) {
  const resources=useResources();
  const copy=resources.security.SessionExpiredDialog;
  const sessionReasons=resources.sessionReasons;
  return <div className={styles.overlay}><section className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="expired-title">
    <h3 id="expired-title">{copy.session_expired}</h3>
    <p>{sessionReasons[expired.reason] || sessionReasons.unknown_or_invalid}</p>
    <strong>{expired.user.displayName || expired.user.email}</strong><p>{expired.user.email}</p>
    <div className={styles.actions}><Button type="button" variant="secondary" onClick={signOut}>{copy.sign_out}</Button><Button type="button" autoFocus variant="primary" onClick={signIn}>{copy.sign_in}</Button></div>
  </section></div>;
}
