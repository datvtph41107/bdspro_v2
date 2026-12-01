import React, {useEffect,useRef,useState} from 'react';
import {auth} from './api.js';

// API determines all access; role-based UI is only an affordance.
export default function Workspaces({sessionId,busy,perform,back,signInAgain}) {
  const [list,setList]=useState(null);
  const [detail,setDetail]=useState(null);
  const [name,setName]=useState('');
  const [kind,setKind]=useState('personal');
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
    const result=await auth.workspaces(sessionId);
    if(mounted.current)setList(result);
  }
  useEffect(()=>{mounted.current=true;void perform(load);return()=>{mounted.current=false}},[sessionId]);
  async function open(id) {
    const result=await auth.workspace(id,sessionId);
    if(mounted.current){setDetail(result);setRename(result.workspace.name);setIdentifier('')}
  }
  async function enter(workspace) {
    try { await open(workspace.id); }
    catch(err) {
      if(workspace.kind!=='team'||err.message!=='team_access_required')throw err;
      await auth.enterWorkspace(workspace.id,sessionId);
      await open(workspace.id);
    }
  }
  function revokeTeam(workspace) {
    void perform(async()=>{
      await auth.changeWorkspace(workspace.id,{action:'revoke_team_sessions'},sessionId);
      if(mounted.current){setDetail(null);await load()}
    });
  }
  function beginSensitive(body) {
    setPassword('');setCode('');setConfirmed(false);setFactor('totp');setSecurity(null);
    setPendingAction(body);
    void perform(async()=>{
      const result=await auth.mfaStatus(sessionId);
      if(typeof result?.enabled!=='boolean'||typeof result.passwordConfigured!=='boolean')throw new Error('unexpected_response');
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
        await auth.changeWorkspace(id,{...pendingAction,currentPassword:password,...(security.enabled?{factor,code}:{})},sessionId);
        if(!mounted.current)return;
        cancelSensitive();setDetail(null);await load();
      } finally {if(mounted.current){setPassword('');setCode('')}}
    });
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
  if(pendingAction&&detail) return <form className="stack" onSubmit={submitSensitive}>
    <h3>{pendingAction.action==='transfer'?'Transfer workspace ownership':'Delete workspace'}</h3>
    <p>{pendingAction.action==='transfer'?'You will become an editor and the selected member will become owner.':'This permanently deletes the empty workspace and its pending invitations.'}</p>
    {!security?<p>Account security status unavailable or loading. Cancel and retry if it does not load.</p>:!security.passwordConfigured?<p>Set a BDSPro password in Account Settings before continuing.</p>:<>
      <label>Current password<input required type="password" autoComplete="current-password" maxLength={256} value={password} onChange={e=>setPassword(e.target.value)}/></label>
      {security.enabled&&<>
        <label>{factor==='totp'?'Authenticator code':'Recovery code'}<input required type="text" autoComplete="one-time-code" inputMode={factor==='totp'?'numeric':'text'} maxLength={factor==='totp'?6:32} pattern={factor==='totp'?'[0-9]{6}':undefined} value={code} onChange={e=>setCode(factor==='totp'?e.target.value.replace(/[^0-9]/g,''):e.target.value)}/></label>
        <button type="button" className="secondary" disabled={busy} onClick={()=>{setFactor(factor==='totp'?'recovery':'totp');setCode('')}}>{factor==='totp'?'Use a recovery code':'Use authenticator code'}</button>
      </>}
      <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I understand the consequences</label>
    </>}
    <button className="danger" disabled={busy||!security?.passwordConfigured||!confirmed||!password||(security.enabled&&(factor==='totp'?code.length!==6:![26,32].includes(code.length)))}>Confirm {pendingAction.action}</button>
    <button type="button" className="secondary" disabled={busy} onClick={cancelSensitive}>Cancel</button>
  </form>;
  if(detail) {
    const {workspace,role:access,members,invitations}=detail;
    const owner=access==='owner';
    return <div className="stack">
      <h3>{workspace.name}</h3><small>{workspace.kind} · {access}</small>
      {detail.teamAccessExpiresAt&&<small>Team access expires {new Date(detail.teamAccessExpiresAt).toLocaleString()}</small>}
      {workspace.kind==='team'&&<button className="secondary" disabled={busy} onClick={()=>{if(window.confirm('End all your sessions for this team? Personal sessions stay active.'))revokeTeam(workspace)}}>Revoke my team sessions</button>}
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
          <button type="button" className="secondary" disabled={busy} onClick={()=>beginSensitive({action:'transfer',targetID:m.userID})}>Transfer ownership</button>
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
      {owner?<button className="danger" disabled={busy||members.length!==1} onClick={()=>beginSensitive({action:'delete'})}>Delete workspace</button>:
        <button className="danger" disabled={busy} onClick={()=>{if(window.confirm('Leave this workspace?'))change({action:'leave'},true)}}>Leave workspace</button>}
      <button className="secondary" disabled={busy} onClick={()=>{setDetail(null);void perform(load)}}>Back to workspaces</button>
    </div>;
  }
  return <div className="stack">
    <h3>Your workspaces</h3>
    {list===null?<p>Workspace list not loaded.</p>:list.workspaces.length===0?<p>No workspaces yet.</p>:list.workspaces.map(w=><div className="workspace-row" key={w.id}><button className="secondary" disabled={busy} onClick={()=>perform(()=>enter(w))}>{w.name}<small>{w.kind} · {w.role}</small></button>
      {w.kind==='team'&&w.role!=='owner'&&<button className="secondary" disabled={busy} onClick={()=>{if(window.confirm('Leave this team?'))void perform(async()=>{await auth.changeWorkspace(w.id,{action:'leave'},sessionId);await load()})}}>Leave team</button>}
      {w.kind==='team'&&<button className="secondary" disabled={busy} onClick={()=>{if(window.confirm('Revoke your access to this team on all eligible sessions?'))revokeTeam(w)}}>Revoke my team sessions</button>}
    </div>)}
    <small>Team access is limited to 12 hours from sign-in. If expired or revoked, authenticate again.</small>
    <button className="secondary" disabled={busy} onClick={signInAgain}>Sign in again for team access</button>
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
