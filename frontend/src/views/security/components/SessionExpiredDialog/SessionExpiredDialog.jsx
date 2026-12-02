import styles from './SessionExpiredDialog.module.css';
import { useResources } from '../../../../core/i18n/index.js';
import React,{useEffect,useRef} from 'react';
import { Button } from '../../../../components/ui/Button/index.js';

export default function SessionExpiredDialog({expired,busy,signOut,signIn}) {
  const resources=useResources();
  const copy=resources.security.SessionExpiredDialog;
  const sessionReasons=resources.sessionReasons;
  const dialog=useRef(null);
  useEffect(()=>{
    const element=dialog.current;
    element.showModal();
    return()=>{if(element.open)element.close()};
  },[]);
  return <dialog ref={dialog} className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="expired-title" aria-describedby="expired-reason" onCancel={event=>event.preventDefault()}>
    <h3 id="expired-title">{copy.session_expired}</h3>
    <p id="expired-reason">{sessionReasons[expired.reason] || sessionReasons.unknown_or_invalid}</p>
    <strong>{expired.user.displayName || expired.user.email}</strong><p>{expired.user.email}</p>
    <div className={styles.actions}><Button type="button" variant="secondary" disabled={busy} onClick={signOut}>{copy.sign_out}</Button><Button type="button" autoFocus variant="primary" disabled={busy} onClick={signIn}>{copy.sign_in}</Button></div>
  </dialog>;
}
