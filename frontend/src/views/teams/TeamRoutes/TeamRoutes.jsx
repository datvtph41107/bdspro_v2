import { useLocale, message, requestErrorMessage, renderMessage } from '../../../core/i18n/index.js';
import React,{useEffect,useLayoutEffect,useState,useRef} from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Breadcrumb } from '../../../components/ui/Breadcrumb/index.js';
import { workspaceService } from '../../../services/workspaceService.js';
import { readTeamSelection } from '../../../core/session/team-selection.js';
import { isSessionInvalid } from '../../../core/http/error.js';


async function openTeam(id,sessionId,{signal,current}){
  if(!current())throw new Error('aborted');
  try{return await workspaceService.workspace(id,sessionId,{signal})}
  catch(error){
    if(error.message!=='team_access_required'||!current())throw error;
    await workspaceService.enterWorkspace(id,sessionId);
    if(!current())throw new Error('aborted');
    return workspaceService.workspace(id,sessionId,{signal});
  }
}

export default function TeamRoutes({children,page,teamId,sessionId,busy,perform,navigate,currentTeam,setCurrentTeam,setRouteTeam,onInvalidSession,signInAgain,isRouteCurrent}){
  const snapshot=useLocale();
  const copy=snapshot.resources.teams.TeamRoutes;
  const [result,setResult]=useState(null);
  const [revision,setRevision]=useState(0);
  const revisionRef=useRef(0);
  const active=useRef(false);
  const [exitTeam,setExitTeam]=useState(null);
  useLayoutEffect(()=>{active.current=true;return()=>{active.current=false}},[]);
  const current=()=>active.current&&isRouteCurrent();
  const back=()=>{if(current())navigate('workspaces')};
  const refresh=()=>{
    if(!current())return;
    const next=++revisionRef.current;
    setRevision(next);
  };
  // One snapshot per load. Loading, list, detail and failure belong to the
  // same attempt. Access-grant acquisition is deliberately not a generic read.
  const snapshotResult=result?.revision===revision?result:null;
  const list=snapshotResult?.list??null;
  const detail=snapshotResult?.detail??null;
  const failure=snapshotResult?.failure??null;
  const loading=page!=='team-create'&&!snapshotResult;
  useEffect(()=>{
    const controller=new AbortController(),signal=controller.signal;
    const readCurrent=()=>current()&&!signal.aborted&&revisionRef.current===revision;
    if(!readCurrent())return()=>controller.abort();
    setRouteTeam(null);
    if(page==='team-create')return()=>controller.abort();

    async function load(){
      let list=null,detail=null,failure=null;
      try{
        if(page==='workspaces'||page==='team-leave'){
          list=await workspaceService.workspaces(sessionId,{signal});
          if(!readCurrent())return;
          const teams=list.workspaces.filter(item=>item.kind==='team');
          if(page==='workspaces'){
            const remembered=teams.find(item=>item.id===readTeamSelection(sessionId));
            if(!remembered)setCurrentTeam(null);
            else{
              // Restoring a label never creates a new team grant.
              try{
                const value=await workspaceService.workspace(remembered.id,sessionId,{signal});
                if(readCurrent())setCurrentTeam({...value.workspace,role:value.role});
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
        const value=await openTeam(teamId,sessionId,{signal,current:readCurrent});
        if(!readCurrent())return;
        if(value.workspace.kind!=='team')throw new Error('workspace_not_found');
        detail=value;
        const team={...value.workspace,role:value.role};
        setRouteTeam(team);
        if(page!=='team-leave')setCurrentTeam(team);
      }catch(error){
        if(!readCurrent())return;
        failure=error?.message?requestErrorMessage(error):message('teams.TeamRoutes.loadFailed');
        if(isSessionInvalid(error))onInvalidSession();
      }finally{
        if(readCurrent())setResult({revision,list,detail,failure});
      }
    }
    void load();
    return()=>controller.abort();
  },[page,teamId,sessionId,revision]);

  function switchTeam(id){
    if(busy||loading||!current())return;
    setExitTeam(null);
    void perform(async()=>{
      if(!current())return;
      try{
        const result=await openTeam(id,sessionId,{current});
        if(current()&&result.workspace.kind==='team')setCurrentTeam({...result.workspace,role:result.role});
      }catch(error){
        if(current()&&['team_access_expired','team_access_required'].includes(error.message)){
          const candidate=list?.workspaces.find(item=>item.id===id&&item.kind==='team'&&item.role!=='owner');
          setExitTeam(candidate||null);
          if(currentTeam?.id===id)setCurrentTeam(null);
        }
        if(current())throw error;
      }
    });
  }
  function create(body){
    void perform(async()=>{
      if(!current())return;
      const result=await workspaceService.createWorkspace(body,sessionId);
      if(!current())return;
      // Creation is committed even if team access cannot be issued.
      try{
        const value=await openTeam(result.id,sessionId,{current});
        if(current())setCurrentTeam({...value.workspace,role:value.role});
      }finally{back()}
    });
  }
  async function change(body){
    if(!current())return;
    await workspaceService.changeWorkspace(teamId,body,sessionId);
    refresh();
  }
  async function leave(body){
    if(!current())return;
    await workspaceService.changeWorkspace(teamId,body,sessionId);
    if(!current())return;
    if(currentTeam?.id===teamId||readTeamSelection(sessionId)===teamId)setCurrentTeam(null);
    back();
  }
  const team=detail?{...detail.workspace,role:detail.role}:list?.workspaces.find(item=>item.id===teamId&&item.kind==='team');
  const model = {
    page, teamId, team, detail, list, currentTeam, busy, loading, sessionId, revision,
    perform, navigate, create, switchTeam, change, leave, back, refresh, onInvalidSession, signInAgain,
    respond: (id,action) => perform(async()=>{if(!current())return;await workspaceService.respondInvitation(id,{action},sessionId);refresh()}),
    revoke: () => perform(async()=>{if(!current())return;await workspaceService.changeWorkspace(teamId,{action:'revoke_team_sessions'},sessionId);if(current()){setCurrentTeam(null);back()}}),
  };
  // This boundary owns data readiness and operation scope, not page selection.
  if(page==='team-create')return children(model);
  if(page==='workspaces')return <>{exitTeam&&list?.workspaces.some(item=>item.id===exitTeam.id&&item.role!=='owner')&&<p className="notice">{copy.you_can_leave}{exitTeam.name}{copy.without_an_active_team_grant}<Button variant="link" disabled={busy} onClick={()=>navigate('team-leave',exitTeam.id)}>{copy.leave_team}</Button></p>}{failure&&<p role="alert" className="error">{renderMessage(failure,snapshot)}</p>}{children(model)}</>;
  if(loading||failure||!team||(page!=='team-leave'&&!detail))return <><Breadcrumb busy={busy} items={[{label:copy.your_team,onClick:back},{label:page==='team-leave'?copy.leave_team:copy.team_settings}]}/><p role={failure?'alert':'status'}>{failure?renderMessage(failure,snapshot):(loading?copy.loading_team:copy.team_unavailable)}</p><Button variant="secondary" disabled={busy||loading} onClick={refresh}>{copy.retry}</Button> <Button variant="link" disabled={busy} onClick={signInAgain}>{copy.sign_in_again}</Button></>;
  return children(model);
}
