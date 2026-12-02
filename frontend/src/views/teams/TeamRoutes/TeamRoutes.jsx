import { useLocale,message,errorMessage,renderMessage } from '../../../core/i18n/index.js';
import React,{useEffect,useState,useRef} from 'react';
import { Button,Breadcrumb } from '../../../components/ui/index.jsx';
import { workspaceService } from '../../../services/workspaceService.js';
import { readTeamSelection } from '../../../core/session/team-selection.js';
import { isSessionInvalid } from '../../../core/http/error.js';
import TeamList from '../TeamList/index.js';
import CreateTeam from '../CreateTeam/index.js';
import TeamProfile from '../TeamProfile/index.js';
import TeamMembers from '../TeamMembers/index.js';
import TeamAccess from '../TeamAccess/index.js';
import LeaveTeam from '../LeaveTeam/index.js';

async function openTeam(id,sessionId,signal){
  try{return await workspaceService.workspace(id,sessionId,{signal})}
  catch(error){
    if(error.message!=='team_access_required'||signal?.aborted)throw error;
    await workspaceService.enterWorkspace(id,sessionId);
    if(signal?.aborted)throw new Error('aborted');
    return workspaceService.workspace(id,sessionId,{signal});
  }
}

export default function TeamRoutes({page,teamId,sessionId,busy,perform,navigate,currentTeam,setCurrentTeam,setRouteTeam,onInvalidSession,signInAgain}){
  const snapshot=useLocale();
  const copy=snapshot.resources.teams.TeamRoutes;
  const [list,setList]=useState(null),[detail,setDetail]=useState(null),[loading,setLoading]=useState(true),[failure,setFailure]=useState(''),[revision,setRevision]=useState(0);
  const active=useRef(false);
  const [exitTeam,setExitTeam]=useState(null);
  useEffect(()=>{active.current=true;return()=>{active.current=false}},[]);
  const back=()=>navigate('workspaces');
  const refresh=()=>{setLoading(true);setRevision(value=>value+1)};
  useEffect(()=>{
    const controller=new AbortController(),signal=controller.signal;
    setLoading(true);setFailure('');setDetail(null);setList(null);setRouteTeam(null);
    async function load(){
      try{
        if(page==='workspaces'||page==='team-leave'){
          const data=await workspaceService.workspaces(sessionId,{signal});
          if(signal.aborted)return;
          setList(data);
          const teams=data.workspaces.filter(item=>item.kind==='team');
          if(page==='workspaces'){
            const remembered=teams.find(item=>item.id===readTeamSelection(sessionId));
            if(!remembered)setCurrentTeam(null);
            else{
              // Restoring a label never creates a new team grant.
              try{
                const value=await workspaceService.workspace(remembered.id,sessionId,{signal});
                if(!signal.aborted)setCurrentTeam({...value.workspace,role:value.role});
              }catch(error){
                if(signal.aborted)return;
                if(isSessionInvalid(error))throw error;
                setCurrentTeam(null);
              }
            }
            return;
          }
          // Leaving as a non-owner is permitted even with an expired team grant.
          const team=teams.find(item=>item.id===teamId);
          if(!team)throw new Error('workspace_not_found');
          setRouteTeam(team);
          if(team.role!=='owner')return;
        }
        if(!teamId)throw new Error('workspace_not_found');
        const value=await openTeam(teamId,sessionId,signal);
        if(signal.aborted)return;
        if(value.workspace.kind!=='team')throw new Error('workspace_not_found');
        setDetail(value);
        const team={...value.workspace,role:value.role};
        setRouteTeam(team);
        if(page!=='team-leave')setCurrentTeam(team);
      }catch(error){if(!signal.aborted){if(isSessionInvalid(error))onInvalidSession();setFailure(error.message?errorMessage(error.code||error.message,error.status):message('teams.TeamRoutes.loadFailed'))}}
      finally{if(!signal.aborted)setLoading(false)}
    }
    if(page==='team-create'){setLoading(false);return()=>controller.abort()}
    void load();return()=>controller.abort();
  },[page,teamId,sessionId,revision]);
  function switchTeam(id){if(busy||loading)return;setExitTeam(null);void perform(async()=>{
    try{
      const result=await openTeam(id,sessionId);
      if(active.current&&result.workspace.kind==='team')setCurrentTeam({...result.workspace,role:result.role});
    }catch(error){
      if(active.current&&['team_access_expired','team_access_required'].includes(error.message)){
        const candidate=list?.workspaces.find(item=>item.id===id&&item.kind==='team'&&item.role!=='owner');
        setExitTeam(candidate||null);
        if(currentTeam?.id===id)setCurrentTeam(null);
      }
      throw error;
    }
  })}
  function create(body){void perform(async()=>{
    const result=await workspaceService.createWorkspace(body,sessionId);
    if(!active.current)return;
    // Creation is committed even if team access cannot be issued. Return to the list in either case.
    try{const value=await openTeam(result.id,sessionId);if(active.current)setCurrentTeam({...value.workspace,role:value.role})}
    finally{if(active.current)back()}
  })}
  async function change(body){await workspaceService.changeWorkspace(teamId,body,sessionId);if(active.current)refresh()}
  async function leave(body){await workspaceService.changeWorkspace(teamId,body,sessionId);if(!active.current)return;if(currentTeam?.id===teamId||readTeamSelection(sessionId)===teamId)setCurrentTeam(null);back()}
  const team=detail?{...detail.workspace,role:detail.role}:list?.workspaces.find(item=>item.id===teamId&&item.kind==='team');
  if(page==='team-create')return <CreateTeam busy={busy} create={create} back={back}/>;
  if(page==='workspaces')return <>{exitTeam&&list?.workspaces.some(item=>item.id===exitTeam.id&&item.role!=='owner')&&<p className="notice">{copy.you_can_leave}{exitTeam.name}{copy.without_an_active_team_grant}<Button variant="link" disabled={busy} onClick={()=>navigate('team-leave',exitTeam.id)}>{copy.leave_team}</Button></p>}{failure&&<p role="alert" className="error">{renderMessage(failure,snapshot)}</p>}<TeamList {...{list,currentTeam,busy,loading,create:()=>navigate('team-create'),settings:id=>navigate('team-profile',id),switchTeam,leave:id=>navigate('team-leave',id),respond:(id,action)=>perform(async()=>{await workspaceService.respondInvitation(id,{action},sessionId);if(active.current)refresh()}),refresh,personal:()=>navigate('personal-workspace'),signInAgain}}/></>;
  if(loading||failure||!team||(page!=='team-leave'&&!detail))return <><Breadcrumb busy={busy} items={[{label:copy.your_team,onClick:back},{label:page==='team-leave'?copy.leave_team:copy.team_settings}]}/><p role={failure?'alert':'status'}>{failure?renderMessage(failure,snapshot):(loading?copy.loading_team:copy.team_unavailable)}</p><Button variant="secondary" disabled={busy||loading} onClick={refresh}>{copy.retry}</Button> <Button variant="link" disabled={busy} onClick={signInAgain}>{copy.sign_in_again}</Button></>;
  if(page==='team-leave')return <LeaveTeam key={teamId+':'+revision} {...{team,detail,sessionId,busy,perform,leave,back,onInvalidSession,manageMembers:()=>navigate('team-members',teamId)}}/>;
  if(page==='team-profile')return <TeamProfile key={teamId+':'+revision} detail={detail} busy={busy} save={body=>perform(()=>change(body))} back={back}/>;
  if(page==='team-members')return <TeamMembers key={teamId} {...{detail,sessionId,busy,perform,change,onInvalidSession}}/>;
  if(page==='team-access')return <TeamAccess detail={detail} busy={busy} signInAgain={signInAgain} leave={()=>navigate('team-leave',teamId)} revoke={()=>perform(async()=>{await workspaceService.changeWorkspace(teamId,{action:'revoke_team_sessions'},sessionId);if(active.current){setCurrentTeam(null);back()}})}/>;
  return null;
}
