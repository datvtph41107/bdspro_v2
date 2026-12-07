import LoadingIndicator from '~/components/ui/LoadingIndicator';
import { routePrivate } from '~/config/routes.config.ts';
import { useLocale, message, requestErrorMessage, renderMessage } from '~/core/i18n/index.js';
import React,{useEffect,useState,useRef} from 'react';
import { useAppDispatch, useAppSelector } from '~/redux/hooks.ts';
import { setEmail } from '~/redux/slices/authentication.slice.ts';
import { useNavigation } from '~/routes/navigation.context.ts';
import { useSessionActions, useOperation } from '~/app/context.js';
import { selectCurrentTeam, setCurrentTeam as updateCurrentTeam, setRouteTeam as updateRouteTeam } from '~/redux/slices/workspace.slice.ts';
import { useAccountScope } from '~/hooks/useAccountScope.ts';
import { useWorkspaceList } from '~/hooks/useWorkspaceList.ts';
import { workspaceApi } from '~/redux/api/workspace.api.ts';
import { readTeamSelection, writeTeamSelection } from '~/core/session/teamSelection.ts';
import { staleOperation } from '~/hooks/useAction.ts';
import { Button } from '~/components/ui/Button/index.js';
import { Breadcrumb } from '~/components/ui/Breadcrumb/index.js';
import { workspaceService } from '~/services/workspaceService.ts';
import { isSessionInvalid, isMutationOutcomeUnknown, requestErrorCode } from '~/core/http/error.ts';


// A short-lived receipt is only for rendering the selected team label.
// The server still checks grants on every detail read and mutation.
const teamLabelFreshFor = 15_000;
function verifiedTeamLabel(detail) {
  return {...detail.workspace, checkedAt: Date.now(), accessExpiresAt: detail.teamAccessExpiresAt};
}
function canReuseTeamLabel(label, id) {
  const now = Date.now();
  return label?.id === id && Number.isFinite(label.checkedAt) &&
    now >= label.checkedAt && now - label.checkedAt < teamLabelFreshFor &&
    Date.parse(label.accessExpiresAt) > now;
}

// The list projects the actor's workspace metadata, own role and incoming
// invitations, not other members, outgoing invitations or team grants.
const listChangingActions = new Set(['rename','update_team_profile','transfer','leave','leave_and_delete','delete']);
const staleMembershipErrors = new Set(['workspace_not_found','workspace_forbidden','workspace_changed','team_name_or_membership_changed','transfer_ownership_first']);
const staleDetailErrors = new Set(['member_not_found','already_workspace_member','team_access_required','team_access_expired','workspace_has_members']);

async function openTeam(id,sessionId,{signal,current}){
  if(!current())throw new Error('aborted');
  try{return await workspaceService.workspace(id,sessionId,{signal})}
  catch(error){
    if(requestErrorCode(error)!=='team_access_required'||!current())throw error;
    await workspaceService.enterWorkspace(id,sessionId);
    if(!current())throw new Error('aborted');
    return workspaceService.workspace(id,sessionId,{signal});
  }
}

// The route view provides its ready content; this boundary owns team reads,
// access-grant acquisition and route-scoped commands.
export default function TeamPage({children}){
  const {page,teamId,navigate}=useNavigation();
  const scope=useAccountScope();
  const selection=scope.record,sessionId=selection.id;
  const {addAccount}=useSessionActions();
  const {busy,perform}=useOperation();
  const dispatch=useAppDispatch();
  const currentTeam=useAppSelector(selectCurrentTeam);
  const current=scope.current,onInvalidSession=scope.onInvalidSession;
  function setCurrentTeam(team){
    if(current()){
      dispatch(updateCurrentTeam(team));
      if(current())writeTeamSelection(sessionId,team?.id);
    }
  }
  function setRouteTeam(team){if(current())dispatch(updateRouteTeam(team))}
  function signInAgain(){if(!current()||busy)return;const address=selection.user.email;addAccount();dispatch(setEmail(address))}

  const snapshot=useLocale();
  const copy=snapshot.resources.teams.TeamPage;
  const [result,setResult]=useState(null);
  const [{revision,allowGrant},setAttempt]=useState({revision:0,allowGrant:true});
  const revisionRef=useRef(0);
  const [exitTeamId,setExitTeamId]=useState(null);
  const back=()=>{if(current())navigate(routePrivate.workspaces.id)};
  const invalidateList=()=>dispatch(workspaceApi.util.invalidateTags([{type:'Workspaces',id:sessionId}]));
  function refresh({readList=true,grant=false}={}){
    if(!current()||revisionRef.current!==revision)return;
    const next=++revisionRef.current;
    setAttempt({revision:next,allowGrant:grant});
    if(needsList&&readList)listRead.refresh();
  }
  const needsList=page===routePrivate.workspaces.id||page===routePrivate.leaveTeam.id;
  const listRead=useWorkspaceList(scope,needsList);
  // The list belongs to RTK Query. Only the dependent detail/grant attempt
  // remains local, keyed to the list's exact successful request when required.
  const listRequestId=needsList?listRead.requestId:undefined;
  const snapshotResult=result?.revision===revision&&result.listRequestId===listRequestId&&
    (!needsList||listRead.data)?result:null;
  const detail=snapshotResult?.detail??null;
  const failure=listRead.failure??snapshotResult?.failure??null;
  // The server-confirmed membership list does not depend on the optional
  // remembered team label. Reveal it as soon as this query succeeds; leave
  // detail still requires its own attempt, and commands remain gated below.
  const list=page===routePrivate.workspaces.id&&!failure
    ? listRead.data : snapshotResult&&needsList&&!failure?listRead.data:null;
  const loading=page!==routePrivate.createTeam.id&&!failure&&!snapshotResult;
  useEffect(()=>{
    const controller=new AbortController(),signal=controller.signal;
    const routeCurrent=()=>current()&&!signal.aborted&&revisionRef.current===revision;
    const readCurrent=()=>routeCurrent()&&(!needsList||listRead.isReady());
    if(!routeCurrent())return()=>controller.abort();
    setRouteTeam(null);
    if(page===routePrivate.createTeam.id||!readCurrent())return()=>controller.abort();

    async function load(){
      let detail=null,failure=null;
      try{
        if(needsList){
          const list=listRead.data;
          if(!list||!readCurrent())return;
          const teams=list.workspaces.filter(item=>item.kind==='team');
          if(page===routePrivate.workspaces.id){
            const remembered=teams.find(item=>item.id===readTeamSelection(sessionId));
            if(!remembered)setCurrentTeam(null);
            else if(revision===0&&canReuseTeamLabel(currentTeam,remembered.id)){
              // The list supplies current display metadata. Preserve the original
              // check time; re-rendering or revisiting cannot extend the receipt.
              setCurrentTeam({...remembered,checkedAt:currentTeam.checkedAt,accessExpiresAt:currentTeam.accessExpiresAt});
            }else{
              // First restoration, stale receipt or explicit refresh: read only,
              // never issue a grant just to display a selected-team label.
              try{
                const value=await workspaceService.workspace(remembered.id,sessionId,{signal});
                if(readCurrent()){
                  if(value.workspace.kind!=='team')throw new Error('workspace_not_found');
                  setCurrentTeam(verifiedTeamLabel(value));
                }
              }catch(error){
                if(!readCurrent())return;
                if(isSessionInvalid(error))throw error;
                setCurrentTeam(null);
              }
            }
            return;
          }
          // Non-owners can leave even without an active team grant.
          const team=teams.find(item=>item.id===teamId);
          if(!team)throw new Error('workspace_not_found');
          setRouteTeam(team);
          if(team.role!=='owner')return;
        }
        if(!teamId)throw new Error('workspace_not_found');
        // A refresh after a write must not automatically recreate a grant.
        const value=allowGrant
          ? await openTeam(teamId,sessionId,{signal,current:readCurrent})
          : await workspaceService.workspace(teamId,sessionId,{signal});
        if(!readCurrent())return;
        if(value.workspace.kind!=='team')throw new Error('workspace_not_found');
        detail=value;
        const team={...value.workspace,role:value.role};
        setRouteTeam(team);
        if(page!==routePrivate.leaveTeam.id)setCurrentTeam(verifiedTeamLabel(value));
      }catch(error){
        if(!readCurrent())return;
        failure=error?.message?requestErrorMessage(error):message('teams.TeamPage.loadFailed');
        if(teamId&&currentTeam?.id===teamId&&['team_access_required','team_access_expired','workspace_not_found'].includes(requestErrorCode(error)))setCurrentTeam(null);
        if(isSessionInvalid(error)) {
          // Reconcile the exact captured session; a failed reconciliation
          // must not become an unhandled rejection or replace the read error.
          try { await onInvalidSession(); }
          catch { if(readCurrent()) console.warn('BDSPro: team session reconciliation failed.'); }
        }
      }finally{
        if(readCurrent())setResult({revision,listRequestId,detail,failure});
      }
    }
    void load();
    return()=>controller.abort();
  },[page,teamId,sessionId,scope.key,revision,allowGrant,needsList,listRequestId,listRead.data]);

  // Only the ready attempt that rendered the command may admit it.
  // Refresh invalidates the attempt synchronously, before React renders.
  const isReady=()=>current()&&revisionRef.current===revision&&
    (page===routePrivate.createTeam.id||Boolean(snapshotResult&&!failure&&(!needsList||listRead.isReady())));
  const run=(operation, actionReady)=> {
    const admitted=()=>isReady()&&(actionReady?.()??true);
    return perform(async()=>{
      if(!admitted())return staleOperation;
      try{return await operation()}
      catch(error){
        // A deliberate read refresh invalidates readiness, not the error
        // feedback for the originating route.
        if(current()||isSessionInvalid(error))throw error;
        return staleOperation;
      }
    },undefined,{isCurrent:admitted});
  };

  function switchTeam(id){
    return run(async()=>{
      if(!list?.workspaces.some(item=>item.id===id&&item.kind==='team'))return staleOperation;
      setExitTeamId(null);
      try{
        const result=await openTeam(id,sessionId,{current:isReady});
        if(isReady()&&result.workspace.kind==='team')setCurrentTeam(verifiedTeamLabel(result));
      }catch(error){
        if(isReady()&&['team_access_expired','team_access_required'].includes(requestErrorCode(error))){
          const candidate=list?.workspaces.find(item=>item.id===id&&item.kind==='team'&&item.role!=='owner');
          setExitTeamId(candidate?.id??null);
          if(currentTeam?.id===id)setCurrentTeam(null);
        }
        throw error;
      }
    });
  }
  function create(body){
    return run(async()=>{
      let listChanged=false;
      try{
        const result=await workspaceService.createWorkspace(body,sessionId);
        listChanged=true;
        if(!current())return;
        // Creation is committed even if team access cannot be issued.
        try{
          const value=await openTeam(result.id,sessionId,{current});
          if(current()&&value.workspace.kind==='team')setCurrentTeam(verifiedTeamLabel(value));
        }finally{back()}
      }catch(error){
        listChanged ||= isMutationOutcomeUnknown(error);
        throw error;
      }finally{if(listChanged)invalidateList()}
    });
  }
  function change(body,actionReady){
    return run(async()=>{
      const affectsList=listChangingActions.has(body.action);
      let listChanged=false;
      try{
        await workspaceService.changeWorkspace(teamId,body,sessionId);
        listChanged=affectsList;
        if(isReady())refresh({readList:false});
      }catch(error){
        const code=requestErrorCode(error);
        const unknown=isMutationOutcomeUnknown(error);
        listChanged=(affectsList&&unknown)||staleMembershipErrors.has(code);
        if(isReady()&&(unknown||listChanged||staleDetailErrors.has(code)))refresh({readList:false});
        throw error;
      }finally{
        if(listChanged)invalidateList();
        // A sensitive ownership transfer may consume a recovery factor.
        if(body.action==='transfer')dispatch(workspaceApi.util.invalidateTags([{type:'MFAStatus',id:sessionId}]));
      }
    },actionReady);
  }
  function leave(body,actionReady){
    return run(async()=>{
      let listChanged=false;
      try{
        await workspaceService.changeWorkspace(teamId,body,sessionId);
        listChanged=true;
        if(!current())return;
        if(currentTeam?.id===teamId||readTeamSelection(sessionId)===teamId)setCurrentTeam(null);
        back();
      }catch(error){
        const code=requestErrorCode(error);
        listChanged=isMutationOutcomeUnknown(error)||staleMembershipErrors.has(code);
        if(isReady()&&(listChanged||staleDetailErrors.has(code)))refresh({readList:false});
        throw error;
      }finally{
        if(listChanged)invalidateList();
        if(body.action==='leave_and_delete')dispatch(workspaceApi.util.invalidateTags([{type:'MFAStatus',id:sessionId}]));
      }
    },actionReady);
  }
  const team=detail?{...detail.workspace,role:detail.role}:list?.workspaces.find(item=>item.id===teamId&&item.kind==='team');
  const exitTeam=list?.workspaces.find(item=>item.id===exitTeamId&&item.kind==='team'&&item.role!=='owner');
  const model = {
    page, teamId, team, detail, list,
    currentTeam: page===routePrivate.workspaces.id&&loading ? null : currentTeam,
    busy, loading, sessionId, revision,
    navigate, create, switchTeam, change, leave, back, refresh: () => refresh(), onInvalidSession, signInAgain,
    respond: (id,action) => run(async()=>{
      if(!list?.invitations.some(item=>item.id===id))return staleOperation;
      let listChanged=false;
      try{
        await workspaceService.respondInvitation(id,{action},sessionId);
        listChanged=true;
      }catch(error){
        listChanged=isMutationOutcomeUnknown(error)||['invitation_expired_or_changed','workspace_not_found'].includes(requestErrorCode(error));
        throw error;
      }finally{if(listChanged)invalidateList()}
    }),
    revoke: () => run(async()=>{
      try{
        await workspaceService.changeWorkspace(teamId,{action:'revoke_team_sessions'},sessionId);
        if(current()){
          if(currentTeam?.id===teamId||readTeamSelection(sessionId)===teamId)setCurrentTeam(null);
          back();
        }
      }catch(error){
        const code=requestErrorCode(error);
        if(isReady()&&(isMutationOutcomeUnknown(error)||staleMembershipErrors.has(code)||staleDetailErrors.has(code)))refresh({readList:false});
        if(staleMembershipErrors.has(code))invalidateList();
        throw error;
      }
    }),
  };
  // This boundary owns data readiness and operation scope, not page selection.
  if(page===routePrivate.createTeam.id)return children(model);
  if(page===routePrivate.workspaces.id)return <>{exitTeam&&<p className="notice">{copy.you_can_leave}{exitTeam.name}{copy.without_an_active_team_grant}<Button variant="link" disabled={busy} onClick={()=>navigate(routePrivate.leaveTeam.id, { teamId: exitTeam.id })}>{copy.leave_team}</Button></p>}{failure&&<p role="alert" className="error">{renderMessage(failure,snapshot)}</p>}{children(model)}</>;
  if(loading||failure||!team||(page!==routePrivate.leaveTeam.id&&!detail))return <><Breadcrumb busy={busy} items={[{label:copy.your_team,onClick:back},{label:page===routePrivate.leaveTeam.id?copy.leave_team:copy.team_settings}]}/>{loading?<LoadingIndicator variant="skeleton" label={copy.loading_team}/>:<p role={failure?'alert':'status'}>{failure?renderMessage(failure,snapshot):copy.team_unavailable}</p>}<Button variant="secondary" disabled={busy||loading} onClick={()=>refresh()}>{copy.retry}</Button> <Button variant="link" disabled={busy} onClick={signInAgain}>{copy.sign_in_again}</Button></>;
  return children(model);
}
