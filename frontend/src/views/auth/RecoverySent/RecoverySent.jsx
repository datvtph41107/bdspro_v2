import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { selectSessionConfirmed } from '~/redux/slices/session.slice.ts';
import { useAppSelector } from '~/redux/hooks.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback } from '~/layouts/PageFrame';
import React, { useEffect, useRef } from 'react';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import styles from './RecoverySent.module.css';

export default function RecoverySent({ email }) {
  const content = useRef(null);
  useEffect(() => { content.current?.focus({ preventScroll: true }); }, []);
  const { backToAccount } = useNavigationActions();
  const busy = useAppSelector(selectBusy);
  const signedIn = useAppSelector(selectSessionConfirmed);
  const copy = useResources($ => $.auth.RecoverySent);

  return (
    <div data-recovery-stage="sent" className={styles.content} ref={content} tabIndex={-1}>
      <PageHeading title={copy.title} resourceKey="auth.RecoverySent"/>
      <PageFeedback/>
      <p className={styles.description}>{copy.a_password_reset_email_has}<strong>{email}</strong>{copy.resetIfAccountExists}</p>
      <Button block disabled={busy} onClick={backToAccount}>{signedIn ? copy.returnToAccount : copy.returnToSignIn}</Button>
    </div>
  );
}
