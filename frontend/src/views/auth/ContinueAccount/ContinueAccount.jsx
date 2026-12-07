import { selectBusy } from '~/redux/slices/operation.slice.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import LoadingIndicator from '~/components/ui/LoadingIndicator';
import { useSessionCandidates, useAppSelector } from '~/redux/hooks.ts';
import { useSessionActions } from '~/app/context.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import { sessionKey } from '~/core/session/sessionStorage.ts';
import styles from './ContinueAccount.module.css';

export default function ContinueAccount() {
  const heading = usePageCopy();
  const { verifiedCandidates, rememberedOnly, candidateUnavailable, candidatesPending, chooserWaiting } = useSessionCandidates();
  const { retryCandidateCheck, addAccount, continueSession, signInRemembered } = useSessionActions();
  const busy = useAppSelector(selectBusy);
  const appText = useResources($ => $.app.App);
  const copy = useResources($ => $.auth.ContinueAccount);
  if (chooserWaiting) return (<><PageHeading {...heading}/><PageFeedback/><div className="stack">
              {candidateUnavailable&&!candidatesPending?<><p role="alert">{appText.the_request_could_not_be}</p><Button disabled={busy} onClick={retryCandidateCheck}>{appText.retrySessionCheck}</Button></>:<LoadingIndicator label={appText.checkingSessions}/>}
              <Button variant="link" disabled={busy} onClick={addAccount}>{appText.return_to_sign_in}</Button>
            </div></>
  );

  const groups = new Map();
  for (const record of verifiedCandidates) {
    const email = record.user.email;
    if (!groups.has(email)) groups.set(email, []);
    groups.get(email).push(record);
  }

  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <div className={styles.accounts}>
    {Array.from(groups, ([email, records]) => <section className={styles.group} role="group" aria-label={email} key={email}>
      <p className={styles.email}>{email}</p>
      {records.map(record => {
        const name = record.user.displayName || email;
        return <div className={styles.rememberedRow} key={sessionKey(record)}>
          <Button layout="multiline" variant="secondary" disabled={busy} onClick={() => continueSession(record)}>
            <span className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">{Array.from(name)[0]?.toUpperCase()}</span>
              <span className={styles.details}>{name}<small>{copy.activeSession}</small></span>
            </span>
          </Button>
        </div>;
      })}
    </section>)}
    {rememberedOnly.map(account => {
      const name = account.displayName || account.email;
      const status = account.status === 'signed_out' ? copy.signedOut : account.status === 'expired' ? copy.sessionExpired : copy.signInRequired;
      return <section className={styles.group} role="group" aria-label={account.email} key={account.id || account.email}>
        <p className={styles.email}>{account.email}</p>
        <div className={styles.rememberedRow}>
          <Button layout="multiline" variant="secondary" disabled={busy} onClick={() => signInRemembered(account)}>
            <span className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">{Array.from(name)[0]?.toUpperCase()}</span>
              <span className={styles.details}>{name}<small>{account.email}</small><small>{status} · {copy.signInAgain}</small></span>
            </span>
          </Button>
        </div>
      </section>;
    })}
    {candidatesPending && <LoadingIndicator variant="inline" label={appText.checkingSessions}/>}
    {candidateUnavailable && !candidatesPending && <div className="stack"><p role="alert">{appText.the_request_could_not_be}</p><Button variant="secondary" disabled={busy} onClick={retryCandidateCheck}>{appText.retrySessionCheck}</Button></div>}
    <div className={styles.addAccount}>
      <Button variant="outline" disabled={busy} onClick={addAccount}>{copy.sign_in_with_a_different}</Button>
    </div>
  </div>
    </>
  );
}
