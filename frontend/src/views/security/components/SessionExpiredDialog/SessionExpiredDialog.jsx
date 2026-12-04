import styles from './SessionExpiredDialog.module.css';
import { useResources } from '../../../../core/i18n/index.js';
import React,{useId} from 'react';
import { Dialog } from '../../../../components/ui/Dialog/index.js';
import { Button } from '../../../../components/ui/Button/index.js';

export default function SessionExpiredDialog({expired,busy,signOut,signIn}) {
  const copy = useResources($ => $.security.SessionExpiredDialog);
  const sessionReasons = useResources($ => $.sessionReasons);
  const titleId=useId(),reasonId=useId();
  return <Dialog className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={reasonId}>
    <h3 id={titleId}>{copy.session_expired}</h3>
    <p id={reasonId}>{sessionReasons[expired.reason] || sessionReasons.unknown_or_invalid}</p>
    <strong>{expired.user.displayName || expired.user.email}</strong><p>{expired.user.email}</p>
    <div className={styles.actions}><Button type="button" variant="secondary" disabled={busy} onClick={signOut}>{copy.sign_out}</Button><Button type="button" data-dialog-initial-focus="" variant="primary" disabled={busy} onClick={signIn}>{copy.sign_in}</Button></div>
  </Dialog>;
}
