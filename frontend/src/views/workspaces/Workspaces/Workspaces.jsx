import { useResources } from '../../../core/i18n/index.js';
import React, {useEffect,useRef,useState} from 'react';
import {Button, Input} from '../../../components/ui/index.jsx';
import { workspaceService } from '../../../services/workspaceService.js';
import { mfaService } from '../../../services/mfaService.js';
// API determines all access; role-based UI is only an affordance.
export default function PersonalWorkspace({sessionId,busy,perform,back}) {
  const resources=useResources(),common=resources.common,copy=resources.workspaces.Workspaces;
  const roles=resources.roles,kinds=resources.workspaceKind;
  const [list,setList]=useState(null);
  const [detail,setDetail]=useState(null);
  const [name,setName]=useState('');
  const kind='personal';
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
    if(mounted.current)setList(result.workspaces.filter(item=>item.kind==='personal'));
  }
  useEffect(()=>{mounted.current=true;void perform(load);return()=>{mounted.current=false}},[sessionId]);
  async function open(id) {
    const result=await workspaceService.workspace(id,sessionId);
    if(result.workspace.kind!=='personal')throw new Error('invalid_workspace');
    if(mounted.current){setDetail(result);setRename(result.workspace.name)}
  }
  function beginSensitive() {
    setPassword('');setCode('');setConfirmed(false);setFactor('totp');setSecurity(null);
    setPendingAction({action:'delete'});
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
  function change(body) {
    const id=detail.workspace.id;
    void perform(async()=>{
      await workspaceService.changeWorkspace(id,body,sessionId);
      if(!mounted.current)return;
      await open(id);await load()
    });
  }
  if(pendingAction&&detail) return <form className="stack" onSubmit={submitSensitive}>
    <h3>{copy.delete_workspace}</h3>
    <p>{copy.this_permanently_deletes_the_empty}</p>
    {!security?<p>{copy.account_security_status_unavailable_or}</p>:!security.passwordConfigured?<p>{copy.set_a_bdspro_password_in}</p>:<>
      <label>{copy.current_password}<Input required type="password" autoComplete="current-password" maxLength={256} value={password} onChange={e=>setPassword(e.target.value)}/></label>
      {security.enabled&&<>
        <label>{factor==='totp'?copy.authenticator_code:copy.recovery_code}<Input required type="text" autoComplete="one-time-code" inputMode={factor==='totp'?'numeric':'text'} maxLength={factor==='totp'?6:32} pattern={factor==='totp'?'[0-9]{6}':undefined} value={code} onChange={e=>setCode(factor==='totp'?e.target.value.replace(/[^0-9]/g,''):e.target.value)}/></label>
        <Button type="button" variant="secondary" disabled={busy} onClick={()=>{setFactor(factor==='totp'?'recovery':'totp');setCode('')}}>{factor==='totp'?copy.use_a_recovery_code:copy.use_authenticator_code}</Button>
      </>}
      <label><Input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{copy.i_understand_the_consequences}</label>
    </>}
    <Button type="submit" variant="danger" disabled={busy||!security?.passwordConfigured||!confirmed||!password||(security.enabled&&(factor==='totp'?code.length!==6:![26,32].includes(code.length)))}>{copy.confirmDelete}</Button>
    <Button type="button" variant="secondary" disabled={busy} onClick={cancelSensitive}>{common.cancel}</Button>
  </form>;
  if(detail) {
    const {workspace,role:access,members}=detail;
    const owner=access==='owner';
    return <div className="stack">
      <h3>{workspace.name}</h3><small>{kinds[workspace.kind]||workspace.kind} · {roles[access]||access}</small>
      {(owner||access==='editor')&&<form className="stack" onSubmit={e=>{e.preventDefault();change({action:'rename',name:rename})}}>
        <label>{copy.workspace_name}<Input required maxLength={100} value={rename} onChange={e=>setRename(e.target.value)}/></label>
        <Button type="submit" disabled={busy}>{copy.save_workspace_name}</Button>
      </form>}
      <h3>{copy.members}</h3>
      {members.map(m=><div key={m.userID} className="surface-row">
        <strong>{m.displayName||m.username||roles.member}</strong><small>{m.username} · {roles[m.role]||m.role}</small>
      </div>)}
      {owner&&<Button variant="danger" disabled={busy||members.length!==1} onClick={beginSensitive}>{copy.delete_workspace}</Button>}
      <Button variant="secondary" disabled={busy} onClick={()=>{setDetail(null);void perform(load)}}>{copy.back_to_workspaces}</Button>
    </div>;
  }
  return <div className="stack">
    <h3>{copy.your_workspaces}</h3>
    {list===null?<p>{copy.workspace_list_not_loaded}</p>:list.length===0?<p>{copy.no_workspaces_yet}</p>:list.map(w=><div className="surface-row" key={w.id}><Button variant="secondary" layout="multiline" disabled={busy} onClick={()=>perform(()=>open(w.id))}>{w.name}<small>{kinds[w.kind]||w.kind} · {roles[w.role]||w.role}</small></Button>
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
