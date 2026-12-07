import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { useAppSelector } from '~/redux/hooks.ts';
import { PageFeedback } from '~/layouts/PageFrame';
import { routePublic } from '~/config/routes.config.ts';
import React from 'react';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import styles from './SignInTimeout.module.css';

export default function SignInTimeout() {
  const { navigate } = useNavigationActions();
  const busy = useAppSelector(selectBusy);
  const copy = useResources($ => $.routes[routePublic.signInTimeout.id]);
  return (
    <>
      <PageFeedback/>
      <section className={styles.status}>
    <svg className={styles.illustration} viewBox="0 0 128 112" fill="none" aria-hidden="true">
      <ellipse cx="64" cy="101" rx="34" ry="5" fill="var(--surface-subtle)"/>
      <circle cx="64" cy="54" r="37" fill="var(--surface)" stroke="var(--muted)" strokeWidth="2"/>
      <path d="M64 33v23l15 9M53 9h22M64 9v8M92 21l7-7" stroke="var(--muted)" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="64" cy="54" r="4" fill="var(--ui-primary)"/>
      <path d="M18 39h10M12 49h12M100 78h13" stroke="var(--ui-primary)" strokeWidth="2" strokeLinecap="round"/>
    </svg>
    <h2>{copy.title}</h2>
    <p>{copy.subtitle}</p>
    <Button block disabled={busy} onClick={() => navigate(routePublic.signIn.id, { replace: true })}>{copy.tryAgain}</Button>
  </section>
    </>
  );
}
