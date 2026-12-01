import React, {useEffect,useRef,useState} from 'react';
import {auth} from './api.js';

// API determines all access; role-based UI is only an affordance.
export default function Workspaces({sessionId,busy,perform,back}) {
  const [list,setList]=useState(null);
  const [detail,setDetail]=useState(null);
  const [name,setName]=useState('');
  const [kind,setKind]=useState('personal');
  const [identifier,setIdentifier]=useState('');
  const [role,setRole]=useState('viewer');
  const [rename,setRename]=useState('');
  const mounted=useRef(false);
  async function load() {
    const result=await auth.workspaces(sessionId);
    if(mounted.current)setList(result);
  }
  useEffect(()=>{mounted.current=true;void perform(load);return()=>{mounted.current=false}},[sessionId]);
  async function open(id) {
    const result=await auth.workspace(id,sessionId);
    if(mounted.current){setDetail(result);setRename(result.workspace.name);setIdentifier('')}
  }
  function change(body,returnToList=false) {
    const id=detail.workspace.id;
    void perform(async()=>{
      await auth.changeWorkspace(id,body,sessionId);
      if(!mounted.current)return;
      if(returnToList){setDetail(null);await load()}else{await open(id);await load()}
    });
  }
  function respond(id,action) {
    void perform(async()=>{await auth.respondInvitation(id,{action},sessionId);await load()});
  }
  if(detail) {
    const {workspace,role:access,members,invitations}=detail;
    const owner=access==='owner';
    return <div className="stack">
      <h3>{workspace.name}</h3><small>{workspace.kind} · {access}</small>
      {(owner||access==='editor')&&<form className="stack" onSubmit={e=>{e.preventDefault();change({action:'rename',name:rename})}}>
        <label>Workspace name<input required maxLength={100} value={rename} onChange={e=>setRename(e.target.value)}/></label>
        <button disabled={busy}>Save workspace name</button>
      </form>}
      <h3>Members</h3>
      {members.map(m=><div key={m.userID} className="workspace-row">
        <strong>{m.displayName||m.username||'Member'}</strong><small>{m.username} · {m.role}</small>
        {owner&&m.role!=='owner'&&<>
          <button type="button" className="secondary" disabled={busy} onClick={()=>change({action:'change_role',targetID:m.userID,role:m.role==='editor'?'viewer':'editor'})}>Make {m.role==='editor'?'viewer':'editor'}</button>
          <button type="button" className="secondary" disabled={busy} onClick={()=>{if(window.confirm('Remove this member?'))change({action:'remove_member',targetID:m.userID})}}>Remove member</button>
          <button type="button" className="secondary" disabled={busy} onClick={()=>{if(window.confirm('Transfer ownership? You will become an editor.'))change({action:'transfer',targetID:m.userID},true)}}>Transfer ownership</button>
        </>}
      </div>)}
      {owner&&workspace.kind==='team'&&<>
        <form className="stack" onSubmit={e=>{e.preventDefault();change({action:'invite',identifier,role})}}>
          <label>Invite a registered account<input required value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder="Username or email"/></label>
          <label>Role<select value={role} onChange={e=>setRole(e.target.value)}><option value="viewer">Viewer</option><option value="editor">Editor</option></select></label>
          <button disabled={busy}>Invite member</button>
        </form>
        <h3>Pending invitations</h3>
        {invitations.map(i=><div className="workspace-row" key={i.id}><span>{i.displayName||i.username} · {i.role}</span><button className="secondary" disabled={busy} onClick={()=>change({action:'revoke_invite',targetID:i.id})}>Cancel invitation</button></div>)}
      </>}
      {owner?<button className="danger" disabled={busy||members.length!==1} onClick={()=>{if(window.confirm('Delete this empty workspace?'))change({action:'delete'},true)}}>Delete workspace</button>:
        <button className="danger" disabled={busy} onClick={()=>{if(window.confirm('Leave this workspace?'))change({action:'leave'},true)}}>Leave workspace</button>}
      <button className="secondary" disabled={busy} onClick={()=>{setDetail(null);void perform(load)}}>Back to workspaces</button>
    </div>;
  }
  return <div className="stack">
    <h3>Your workspaces</h3>
    {list===null?<p>Workspace list not loaded.</p>:list.workspaces.length===0?<p>No workspaces yet.</p>:list.workspaces.map(w=><button className="secondary" key={w.id} disabled={busy} onClick={()=>perform(()=>open(w.id))}>{w.name}<small>{w.kind} · {w.role}</small></button>)}
    <h3>Invitations</h3>
    {list?.invitations.length===0&&<p>No pending invitations.</p>}
    {list?.invitations.map(i=><div className="workspace-row" key={i.id}><strong>{i.name}</strong><small>{i.role} · expires {new Date(i.expiresAt).toLocaleString()}</small><button disabled={busy} onClick={()=>respond(i.id,'accept')}>Accept invitation</button><button className="secondary" disabled={busy} onClick={()=>respond(i.id,'decline')}>Decline</button></div>)}
    <h3>Create workspace</h3>
    <form className="stack" onSubmit={e=>{e.preventDefault();void perform(async()=>{await auth.createWorkspace({name,kind},sessionId);if(mounted.current)setName('');await load()})}}>
      <label>Workspace type<select value={kind} onChange={e=>setKind(e.target.value)}><option value="personal">Personal</option><option value="team">Team</option></select></label>
      <label>Workspace name<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
      <button disabled={busy}>Create workspace</button>
    </form>
    <button className="secondary" disabled={busy} onClick={()=>perform(load)}>Refresh</button>
    <button className="link" disabled={busy} onClick={back}>Back to account</button>
  </div>;
}
