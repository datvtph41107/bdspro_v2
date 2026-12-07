import styles from './SessionExpiredDialog.module.css';
import { useResources } from '../../../../core/i18n/index.js';
import React,{useId} from 'react';
import { Dialog } from '../../../../components/ui/Dialog/index.js';
import { Button } from '../../../../components/ui/Button/index.js';
import { useAppSelector } from '~/redux/hooks.ts';
import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { selectHasSessionCandidates } from '~/redux/slices/session.slice.ts';
import { useSessionActions } from '~/app/context.js';

export default function SessionExpiredDialog({ expired }) {
  const busy = useAppSelector(selectBusy);
  const hasCandidates = useAppSelector(selectHasSessionCandidates);
  const { resolveExpiredSession } = useSessionActions();

  const copy = useResources($ => $.security.SessionExpiredDialog);
  const sessionReasons = useResources($ => $.sessionReasons);
  const titleId=useId(),reasonId=useId();
  return <Dialog className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={reasonId}>
    <h3 id={titleId}>{copy.session_expired}</h3>
    <p id={reasonId}>{Object.hasOwn(sessionReasons, expired.reason) ? sessionReasons[expired.reason] : sessionReasons.unknown_or_invalid}</p>
    <strong>{expired.user.displayName || expired.user.email}</strong><p>{expired.user.email}</p>
    <div className={styles.actions}>
      <Button type="button" variant="secondary" disabled={busy}
        onClick={() => resolveExpiredSession(expired, 'another-account')}>
        {hasCandidates ? copy.back_to_accounts : copy.use_another_account}
      </Button>
      <Button type="button" data-dialog-initial-focus="" variant="primary" disabled={busy}
        onClick={() => resolveExpiredSession(expired, 'sign-in')}>{copy.sign_in}</Button>
    </div>
  </Dialog>;
}
