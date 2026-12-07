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
  const { verifiedCandidates, candidateUnavailable, candidatesPending, chooserWaiting } = useSessionCandidates();
  const { retryCandidateCheck, addAccount, continueSession } = useSessionActions();
  const busy = useAppSelector(selectBusy);
  const appText = useResources($ => $.app.App);
  const copy = useResources($ => $.auth.ContinueAccount);
  // Never render the chooser heading or identity rows before verification.
  // A confirmed empty result is redirected by the session controller.
  if (chooserWaiting) return (<><PageFeedback/><div className="stack">
      {candidateUnavailable && !candidatesPending ? <>
        <p role="alert">{appText.the_request_could_not_be}</p>
        <Button disabled={busy} onClick={retryCandidateCheck}>{appText.retrySessionCheck}</Button>
        <Button variant="link" disabled={busy} onClick={addAccount}>{appText.return_to_sign_in}</Button>
      </> : <LoadingIndicator label={appText.checkingSessions}/>}
    </div></>);

  // An account chooser presents identities, not the device/session history.
  // If one account has multiple verified sessions, prefer the newest.
  const accounts = new Map();
  for (const record of verifiedCandidates) {
    const previous = accounts.get(record.user.id);
    if (!previous || Date.parse(record.createdAt) >= Date.parse(previous.createdAt)) accounts.set(record.user.id, record);
  }

  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <div className={styles.accounts}>
    {Array.from(accounts.values(), record => {
      const email = record.user.email;
      const name = record.user.displayName || email;
      return <section className={styles.group} role="group" aria-label={email} key={record.user.id}>
        <p className={styles.email}>{email}</p>
        <div className={styles.accountRow} key={sessionKey(record)}>
          <Button layout="multiline" variant="secondary" disabled={busy} onClick={() => continueSession(record)}>
            <span className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">{Array.from(name)[0]?.toUpperCase()}</span>
              <span className={styles.details}>{name}<small>{copy.activeSession}</small></span>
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
