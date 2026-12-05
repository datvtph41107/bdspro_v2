import styles from './SessionExpiredDialog.module.css';
import { useResources } from '../../../../core/i18n/index.js';
import React,{useId} from 'react';
import { Dialog } from '../../../../components/ui/Dialog/index.js';
import { Button } from '../../../../components/ui/Button/index.js';
import { useAppDispatch, useAppSelector, useAppStore } from '~/redux/hooks.ts';
import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { selectExpired, setExpired } from '~/redux/slices/session.slice.ts';
import { setEmail } from '~/redux/slices/authentication.slice.ts';
import { routePublic } from '~/config/routes.config.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';

export default function SessionExpiredDialog({ expired }) {
  const store = useAppStore();
  const dispatch = useAppDispatch();
  const busy = useAppSelector(selectBusy);
  const { navigate } = useNavigationActions();

  // A stale dialog must not dismiss or overwrite a newer expiry.
  function current() {
    const state = store.getState();
    return selectExpired(state) === expired && !selectBusy(state);
  }

  function signOut() {
    if (!current()) return;
    dispatch(setExpired(null));
    navigate(routePublic.continueAccount.id);
  }

  function signIn() {
    if (!current()) return;
    dispatch(setEmail(expired.reason === 'email_changed' ? '' : expired.user.email));
    dispatch(setExpired(null));
    navigate(routePublic.signIn.id);
  }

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
