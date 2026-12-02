import { useResources,useDateFormatter } from '../../../core/i18n/index.js';
import React, {useEffect,useRef,useState} from 'react';
import {Button, Input, Select} from '../../../components/ui/index.jsx';
import { workspaceService } from '../../../services/workspaceService.js';
import { mfaService } from '../../../services/mfaService.js';
// API determines all access; role-based UI is only an affordance.
export default function Workspaces({sessionId,busy,perform,back,signInAgain}) {
  const resources=useResources(),common=resources.common,copy=resources.workspaces.Workspaces;
  const formatDate=useDateFormatter(),roles=resources.roles,kinds=resources.workspaceKind;
  const [list,setList]=useState(null);
  const [detail,setDetail]=useState(null);
  const [name,setName]=useState('');
  const kind='personal';
  const [identifier,setIdentifier]=useState('');
  const [role,setRole]=useState('viewer');
  const [rename,setRename]=useState('');
  const [security,setSecurity]=useState(null);
  const [pendingAction,setPendingAction]=useState(null);
  const [password,setPassword]=useState('');
  const [factor,setFactor]=useState('totp');
  const [code,setCode]=useState('');
  const [confirmed,setConfirmed]=useState(false);
  const mounted=useRef(false);
  async function load() {
    const result=await workspaceService.workspaces(sessionId);
    if(mounted.current)setList({workspaces:result.workspaces.filter(item=>item.kind==='personal'),invitations:[]});
  }
  useEffect(()=>{mounted.current=true;void perform(load);return()=>{mounted.current=false}},[sessionId]);
  async function open(id) {
    const result=await workspaceService.workspace(id,sessionId);
    if(mounted.current){setDetail(result);setRename(result.workspace.name);setIdentifier('')}
  }
  async function enter(workspace) {
    try { await open(workspace.id); }
    catch(err) {
      if(workspace.kind!=='team'||err.message!=='team_access_required')throw err;
      await workspaceService.enterWorkspace(workspace.id,sessionId);
      await open(workspace.id);
    }
  }
  function revokeTeam(workspace) {
    void perform(async()=>{
      await workspaceService.changeWorkspace(workspace.id,{action:'revoke_team_sessions'},sessionId);
      if(mounted.current){setDetail(null);await load()}
    });
  }
  function beginSensitive(body) {
    setPassword('');setCode('');setConfirmed(false);setFactor('totp');setSecurity(null);
    setPendingAction(body);
    void perform(async()=>{
      const result=await mfaService.mfaStatus(sessionId);
      if(mounted.current)setSecurity(result);
    });
  }
  function cancelSensitive() {
    setPendingAction(null);setPassword('');setCode('');setConfirmed(false);setSecurity(null);
  }
  function submitSensitive(event) {
    event.preventDefault();
    if(!pendingAction||!confirmed||!security?.passwordConfigured||!password)return;
    const id=detail.workspace.id;
    void perform(async()=>{
      try {
        await workspaceService.changeWorkspace(id,{...pendingAction,currentPassword:password,...(security.enabled?{factor,code}:{})},sessionId);
        if(!mounted.current)return;
        cancelSensitive();setDetail(null);await load();
      } finally {if(mounted.current){setPassword('');setCode('')}}
    });
  }
  function change(body,returnToList=false) {
    const id=detail.workspace.id;
    void perform(async()=>{
      await workspaceService.changeWorkspace(id,body,sessionId);
      if(!mounted.current)return;
      if(returnToList){setDetail(null);await load()}else{await open(id);await load()}
    });
  }
  function respond(id,action) {
    void perform(async()=>{await workspaceService.respondInvitation(id,{action},sessionId);await load()});
  }
  if(pendingAction&&detail) return <form className="stack" onSubmit={submitSensitive}>
    <h3>{pendingAction.action==='transfer'?copy.transfer_workspace_ownership:copy.delete_workspace}</h3>
    <p>{pendingAction.action==='transfer'?copy.you_will_become_an_editor:copy.this_permanently_deletes_the_empty}</p>
    {!security?<p>{copy.account_security_status_unavailable_or}</p>:!security.passwordConfigured?<p>{copy.set_a_bdspro_password_in}</p>:<>
      <label>{copy.current_password}<Input required type="password" autoComplete="current-password" maxLength={256} value={password} onChange={e=>setPassword(e.target.value)}/></label>
      {security.enabled&&<>
        <label>{factor==='totp'?copy.authenticator_code:copy.recovery_code}<Input required type="text" autoComplete="one-time-code" inputMode={factor==='totp'?'numeric':'text'} maxLength={factor==='totp'?6:32} pattern={factor==='totp'?'[0-9]{6}':undefined} value={code} onChange={e=>setCode(factor==='totp'?e.target.value.replace(/[^0-9]/g,''):e.target.value)}/></label>
        <Button type="button" variant="secondary" disabled={busy} onClick={()=>{setFactor(factor==='totp'?'recovery':'totp');setCode('')}}>{factor==='totp'?copy.use_a_recovery_code:copy.use_authenticator_code}</Button>
      </>}
      <label><Input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{copy.i_understand_the_consequences}</label>
    </>}
    <Button type="submit" variant="danger" disabled={busy||!security?.passwordConfigured||!confirmed||!password||(security.enabled&&(factor==='totp'?code.length!==6:![26,32].includes(code.length)))}>{pendingAction.action==='transfer'?copy.confirmTransfer:copy.confirmDelete}</Button>
    <Button type="button" variant="secondary" disabled={busy} onClick={cancelSensitive}>{common.cancel}</Button>
  </form>;
  if(detail) {
    const {workspace,role:access,members,invitations}=detail;
    const owner=access==='owner';
    return <div className="stack">
      <h3>{workspace.name}</h3><small>{kinds[workspace.kind]||workspace.kind} · {roles[access]||access}</small>
      {detail.teamAccessExpiresAt&&<small>{copy.team_access_expires}{formatDate(detail.teamAccessExpiresAt)}</small>}
      {workspace.kind==='team'&&<Button variant="secondary" disabled={busy} onClick={()=>{if(window.confirm(copy.end_all_your_sessions_for))revokeTeam(workspace)}}>{copy.revoke_my_team_sessions}</Button>}
      {(owner||access==='editor')&&<form className="stack" onSubmit={e=>{e.preventDefault();change({action:'rename',name:rename})}}>
        <label>{copy.workspace_name}<Input required maxLength={100} value={rename} onChange={e=>setRename(e.target.value)}/></label>
        <Button type="submit" disabled={busy}>{copy.save_workspace_name}</Button>
      </form>}
      <h3>{copy.members}</h3>
      {members.map(m=><div key={m.userID} className="surface-row">
        <strong>{m.displayName||m.username||roles.member}</strong><small>{m.username} · {roles[m.role]||m.role}</small>
        {owner&&m.role!=='owner'&&<>
          <Button type="button" variant="secondary" disabled={busy} onClick={()=>change({action:'change_role',targetID:m.userID,role:m.role==='editor'?'viewer':'editor'})}>{copy.make}{roles[m.role==='editor'?'viewer':'editor']}</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={()=>{if(window.confirm(copy.remove_this_member))change({action:'remove_member',targetID:m.userID})}}>{copy.remove_member}</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={()=>beginSensitive({action:'transfer',targetID:m.userID})}>{copy.transfer_ownership}</Button>
        </>}
      </div>)}
      {owner&&workspace.kind==='team'&&<>
        <form className="stack" onSubmit={e=>{e.preventDefault();change({action:'invite',identifier,role})}}>
          <label>{copy.invite_a_registered_account}<Input required value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder={copy.username_or_email}/></label>
          <label>{copy.role}<Select value={role} onChange={e=>setRole(e.target.value)}><option value="viewer">{copy.viewer}</option><option value="editor">{copy.editor}</option></Select></label>
          <Button type="submit" disabled={busy}>{copy.invite_member}</Button>
        </form>
        <h3>{copy.pending_invitations}</h3>
        {invitations.map(i=><div className="surface-row" key={i.id}><span>{i.displayName||i.username} · {roles[i.role]||i.role}</span><Button variant="secondary" disabled={busy} onClick={()=>change({action:'revoke_invite',targetID:i.id})}>{copy.cancel_invitation}</Button></div>)}
      </>}
      {owner?<Button variant="danger" disabled={busy||members.length!==1} onClick={()=>beginSensitive({action:'delete'})}>{copy.delete_workspace}</Button>:
        <Button variant="danger" disabled={busy} onClick={()=>{if(window.confirm(copy.leave_this_workspace))change({action:'leave'},true)}}>{copy.leave_workspace}</Button>}
      <Button variant="secondary" disabled={busy} onClick={()=>{setDetail(null);void perform(load)}}>{copy.back_to_workspaces}</Button>
    </div>;
  }
  return <div className="stack">
    <h3>{copy.your_workspaces}</h3>
    {list===null?<p>{copy.workspace_list_not_loaded}</p>:list.workspaces.length===0?<p>{copy.no_workspaces_yet}</p>:list.workspaces.map(w=><div className="surface-row" key={w.id}><Button variant="secondary" layout="multiline" disabled={busy} onClick={()=>perform(()=>enter(w))}>{w.name}<small>{kinds[w.kind]||w.kind} · {roles[w.role]||w.role}</small></Button>
      {w.kind==='team'&&w.role!=='owner'&&<Button variant="secondary" disabled={busy} onClick={()=>{if(window.confirm(copy.leave_this_team))void perform(async()=>{await workspaceService.changeWorkspace(w.id,{action:'leave'},sessionId);await load()})}}>{copy.leave_team}</Button>}
      {w.kind==='team'&&<Button variant="secondary" disabled={busy} onClick={()=>{if(window.confirm(copy.revoke_your_access_to_this))revokeTeam(w)}}>{copy.revoke_my_team_sessions}</Button>}
    </div>)}
    <h3>{copy.create_workspace}</h3>
    <form className="stack" onSubmit={e=>{e.preventDefault();void perform(async()=>{await workspaceService.createWorkspace({name,kind},sessionId);if(mounted.current)setName('');await load()})}}>
      <label>{copy.workspace_name}<Input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
      <Button type="submit" disabled={busy}>{copy.create_workspace}</Button>
    </form>
    <Button variant="secondary" disabled={busy} onClick={()=>perform(load)}>{common.refresh}</Button>
    <Button variant="link" disabled={busy} onClick={back}>{copy.back_to_teams}</Button>
  </div>;
}
