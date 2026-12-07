import React from 'react';
import { useSessionCandidates, useAppSelector } from '~/redux/hooks.ts';
import { useSessionActions } from '~/app/context.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import LoadingIndicator from '~/components/ui/LoadingIndicator';
import PageHeading from '~/components/ui/PageHeading';
import ReadFailure from '~/components/ui/ReadFailure';
import { selectBusy, selectFailure } from '~/redux/slices/operation.slice.ts';
import { selectSelectedSession, selectSessionConfirmed } from '~/redux/slices/session.slice.ts';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { useAccountScope } from '~/hooks/useAccountScope.ts';
import { useWorkspaceList } from '~/hooks/useWorkspaceList.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { workspaceEntryTarget } from '~/routes/workspaceEntry.ts';
import { routePrivate } from '~/config/routes.config.ts';
import { TeamAvatar } from '~/components/team/TeamAvatar/index.js';
import styles from './ContinueAccount.module.css';

export default function ContinueAccount() {
  const selected=useAppSelector(selectSelectedSession);
  const confirmed=useAppSelector(selectSessionConfirmed);
  if (selected && confirmed) return <WorkspaceChoices/>;
  return <BrowserRestoration selected={Boolean(selected)}/>;
}

function BrowserRestoration({selected}) {
  const {candidateUnavailable,candidatesPending}=useSessionCandidates();
  const {retryCandidateCheck,retrySelection}=useSessionActions();
  const busy=useAppSelector(selectBusy);
  const failure=useAppSelector(selectFailure);
  const copy=useResources($=>$.app.App);
  return <><PageFeedback/><div className="stack">
    {selected ? (failure?<Button variant="secondary" disabled={busy} onClick={retrySelection}>{copy.retry}</Button>:<LoadingIndicator label={copy.checking_account_information}/>)
      : candidateUnavailable&&!candidatesPending?<><p role="alert">{copy.the_request_could_not_be}</p>
      <Button variant="secondary" disabled={busy} onClick={retryCandidateCheck}>{copy.retrySessionCheck}</Button></>
      : <LoadingIndicator label={copy.checkingSessions}/>}
  </div></>;
}

function WorkspaceChoices() {
  const heading=usePageCopy();
  const scope=useAccountScope();
  const read=useWorkspaceList(scope);
  const {navigate}=useNavigationActions();
  const {startAccountSwitch,resumeWorkspace}=useSessionActions();
  const busy=useAppSelector(selectBusy);
  const copy=useResources($=>$.auth.ContinueAccount);
  const common=useResources($=>$.common);
  const roles=useResources($=>$.roles);
  const name=scope.record.user.displayName||scope.record.user.email;
  const workspaces=read.data?.workspaces??[];
  function enter(item) {
    if (busy||!read.isReady()||!scope.current()) return;
    const target=workspaceEntryTarget(item);
    navigate(target.page,{teamId:target.teamId,workspaceId:target.workspaceId});
  }
  return <>
    <PageHeading {...heading}/><PageFeedback/>
    <div className={styles.accounts}>
      <div className={styles.identity}><span className={styles.avatar} aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>
        <span className={styles.details}><strong>{name}</strong><small>{scope.record.user.email}</small><small>{copy.activeSession}</small></span>
      </div>
      <div className={styles.group}>
        {read.loading?<LoadingIndicator variant="skeleton" shape="list" label={copy.loadingWorkspaces}/>:read.failure?
          <><ReadFailure failure={read.failure}/><Button variant="secondary" disabled={busy} onClick={read.refresh}>{common.retry}</Button></>:
          !workspaces.length?<><p>{copy.noWorkspaces}</p><Button variant="secondary" disabled={busy} onClick={()=>navigate(routePrivate.workspaces.id)}>{copy.manageWorkspaces}</Button></>:
          ['personal','team'].map(kind=>{
            const rows=workspaces.filter(item=>item.kind===kind);
            return rows.length>0&&<section key={kind} className={styles.workspaceChoices}>
              <h3 className={styles.groupTitle}>{kind==='personal'?copy.personalGroup:copy.teamGroup}</h3>
              {rows.map(item=><div key={item.id} className={styles.accountRow}>
                <Button variant="ghost" layout="multiline" disabled={busy||read.loading} onClick={()=>enter(item)}>
                  <span className={styles.identity}><TeamAvatar name={item.name} color={item.logoColor} size="xs"/>
                    <span className={styles.details}><strong>{item.name}</strong><small>{roles[item.role]} · {kind==='personal'?copy.personalSettings:copy.teamSettings}</small></span>
                    <span className={styles.chevron} aria-hidden="true">›</span>
                  </span>
                </Button>
              </div>)}
            </section>;
          })}
      </div>
      <div className={styles.addAccount}><Button variant="secondary" disabled={busy} onClick={()=>startAccountSwitch()}>{copy.sign_in_with_a_different}</Button></div>
      <Button variant="link" disabled={busy} onClick={resumeWorkspace}>{copy.backToWorkspace}</Button>
    </div>
  </>;
}
