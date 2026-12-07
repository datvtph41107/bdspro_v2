import { selectBusy } from '~/redux/slices/operation.slice.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React, { useState } from 'react';
import LoadingIndicator from '~/components/ui/LoadingIndicator';
import { useSessionCandidates, useAppSelector, useAppStore } from '~/redux/hooks.ts';
import { useSessionActions } from '~/app/context.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import { candidateKey, sameCandidate } from '~/core/session/sessionStorage.ts';
import { selectSessionCandidates, selectSelectedSession, selectRestoreRevision } from '~/redux/slices/session.slice.ts';
import { selectNavigation } from '~/redux/slices/navigation.slice.ts';
import { routePublic } from '~/config/routes.config.ts';
import { useScopedRead } from '~/hooks/useScopedRead.ts';
import ReadFailure from '~/components/ui/ReadFailure';
import { TeamAvatar } from '~/components/team/TeamAvatar';
import styles from './ContinueAccount.module.css';

export default function ContinueAccount() {
  const heading = usePageCopy();
  const { verifiedAccounts, candidateUnavailable, candidatesPending, chooserWaiting } = useSessionCandidates();
  const { retryCandidateCheck, addAccount, continueSession } = useSessionActions();
  const busy = useAppSelector(selectBusy);
  const appText = useResources($ => $.app.App);
  const copy = useResources($ => $.auth.ContinueAccount);
  const [expanded, setExpanded] = useState(null);
  // Never render the chooser heading or identity rows before verification.
  // A confirmed empty result is redirected by the session controller.
  if (chooserWaiting) return (<><PageFeedback/><div className="stack">
      {candidateUnavailable && !candidatesPending ? <>
        <p role="alert">{appText.the_request_could_not_be}</p>
        <Button disabled={busy} onClick={retryCandidateCheck}>{appText.retrySessionCheck}</Button>
        <Button variant="link" disabled={busy} onClick={addAccount}>{appText.return_to_sign_in}</Button>
      </> : <LoadingIndicator label={appText.checkingSessions}/>}
    </div></>);

  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <div className={styles.accounts}>
    {verifiedAccounts.map(record => {
      const email = record.user.email;
      const name = record.user.displayName || email;
      return <section className={styles.group} role="group" aria-label={email} key={record.user.id}>
        <p className={styles.email}>{email}</p>
        <div className={styles.accountRow} key={candidateKey(record)}>
          <Button layout="multiline" variant="secondary" disabled={busy} onClick={() => continueSession(record)}>
            <span className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">{Array.from(name)[0]?.toUpperCase()}</span>
              <span className={styles.details}>{name}<small>{copy.activeSession}</small></span>
            </span>
          </Button>
        </div>
        <Button variant="link" size="sm" disabled={busy} aria-expanded={expanded === candidateKey(record)}
          onClick={() => setExpanded(previous => previous === candidateKey(record) ? null : candidateKey(record))}>
          {expanded === candidateKey(record) ? copy.hideWorkspaces : copy.chooseWorkspace}
        </Button>
        {expanded === candidateKey(record) && <WorkspaceChoices key={candidateKey(record)} record={record}
          busy={busy} onChoose={continueSession} onInvalidSession={retryCandidateCheck}/>}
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


// Only the explicitly expanded, currently verified candidate is read.
// No eager N-account workspace requests, no invitation rendering, no grant
// issuance, and no cross-account persistence in Redux or browser storage.
function WorkspaceChoices({record,busy,onChoose,onInvalidSession}) {
  const store=useAppStore();
  const {revision}=useAppSelector(selectNavigation);
  const restoreRevision=useAppSelector(selectRestoreRevision);
  const copy=useResources($=>$.auth.ContinueAccount);
  const common=useResources($=>$.common);
  const kinds=useResources($=>$.workspaceKind);
  const roles=useResources($=>$.roles);
  const current=()=>{
    const state=store.getState();
    const navigation=selectNavigation(state);
    return navigation.page===routePublic.continueAccount.id && navigation.revision===revision &&
      selectRestoreRevision(state)===restoreRevision && !selectSelectedSession(state) &&
      selectSessionCandidates(state).verifiedAccounts.some(item=>sameCandidate(item,record));
  };
  const read=useScopedRead({
    scopeKey:JSON.stringify([revision,restoreRevision,candidateKey(record)]),
    isCurrent:current,
    read:async ({signal,current:active})=>{
      const {workspaceService}=await import('~/services/workspaceService.ts');
      if(!active()) return [];
      const result=await workspaceService.list(record.id,{signal});
      return result.workspaces;
    },
    onInvalidSession,
  });
  return <div className={styles.workspaceChoices} aria-busy={read.loading}>
    {read.loading?<LoadingIndicator variant="inline" label={common.loading}/>:
      read.failure?<><ReadFailure failure={read.failure}/><Button variant="link" disabled={busy} onClick={read.refresh}>{common.retry}</Button></>:
      !read.data?.length?<p role="status">{copy.noWorkspaces}</p>:
      read.data.map(workspace=><div className={styles.accountRow} key={workspace.id}>
        <Button variant="secondary" layout="multiline" disabled={busy}
          onClick={()=>{if(read.isReady())onChoose(record,{kind:workspace.kind,id:workspace.id});}}>
          <span className={styles.identity}>
            <TeamAvatar name={workspace.name} color={workspace.logoColor} size="xs"/>
            <span className={styles.details}>{workspace.name}<small>{kinds[workspace.kind]} · {roles[workspace.role]} · {workspace.kind==='team'?copy.teamSettings:copy.personalSettings}</small></span>
          </span>
        </Button>
      </div>)}
  </div>;
}
