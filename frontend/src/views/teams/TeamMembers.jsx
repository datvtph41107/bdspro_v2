import React,{useState,useEffect} from 'react';
import { Button,Input,Select } from '../../components/ui/index.jsx';
import { mfaService } from '../../services/mfaService.js';
import TeamReauthentication,{canReauthenticate} from './components/TeamReauthentication.jsx';
import styles from './Teams.module.css';
export default function TeamMembers({detail,sessionId,busy,perform,change}){
  const owner=detail.role==='owner';
  const [identifier,setIdentifier]=useState(''),[role,setRole]=useState('viewer'),[target,setTarget]=useState(null);
  const [security,setSecurity]=useState(null),[password,setPassword]=useState(''),[factor,setFactor]=useState('totp'),[code,setCode]=useState('');
  useEffect(()=>{if(!target)return;let active=true;mfaService.mfaStatus(sessionId).then(v=>{if(active)setSecurity(v)}).catch(()=>{if(active)setSecurity({passwordConfigured:false})});return()=>{active=false}},[target,sessionId]);
  const mutate=body=>perform(()=>change(body));
  function close(){setTarget(null);setPassword('');setCode('');setSecurity(null);setFactor('totp')}
  return <section className={styles.members}><h2>Members</h2><p>Manage the people and roles in your team.</p>
    {owner&&<form className={styles.invite} onSubmit={e=>{e.preventDefault();void perform(async()=>{await change({action:'invite',identifier:identifier.trim(),role});setIdentifier('')})}}>
      <label>Invite a registered account<Input required value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder="Username or email" disabled={busy}/></label>
      <label>Role<Select value={role} disabled={busy} onChange={e=>setRole(e.target.value)}><option value="viewer">Viewer</option><option value="editor">Editor</option></Select></label><Button type="submit" disabled={busy||!identifier.trim()}>Invite member</Button></form>}
    {detail.members.map(member=><div className={styles.member} key={member.userID}><div><strong>{member.displayName||member.username||'Member'}</strong><small>{member.username} · {member.role}</small></div>{owner&&member.role!=='owner'&&<div className={styles.cardActions}>
      <Button variant="secondary" disabled={busy} onClick={()=>mutate({action:'change_role',targetID:member.userID,role:member.role==='editor'?'viewer':'editor'})}>Make {member.role==='editor'?'viewer':'editor'}</Button>
      <Button variant="secondary" disabled={busy} onClick={()=>{if(window.confirm('Remove this member?'))void mutate({action:'remove_member',targetID:member.userID})}}>Remove</Button>
      <Button variant="secondary" disabled={busy} onClick={()=>{close();setTarget(member)}}>Transfer ownership</Button></div>}</div>)}
    {owner&&<section className={styles.extra}><h3>Pending invitations</h3>{detail.invitations.length===0?<p>No pending invitations.</p>:detail.invitations.map(i=><div className={styles.member} key={i.id}><span>{i.displayName||i.username} · {i.role}</span><Button variant="secondary" disabled={busy} onClick={()=>mutate({action:'revoke_invite',targetID:i.id})}>Cancel invitation</Button></div>)}</section>}
    {target&&owner&&<form className={styles.sensitive} onSubmit={e=>{e.preventDefault();if(!canReauthenticate(security,password,factor,code))return;void perform(async()=>{try{await change({action:'transfer',targetID:target.userID,currentPassword:password,...(security.enabled?{factor,code}:{})});close()}finally{setPassword('');setCode('')}})}}>
      <h3>Transfer ownership to {target.displayName||target.username}?</h3><p>You will become an editor.</p><TeamReauthentication {...{security,password,setPassword,factor,setFactor,code,setCode,busy}}/><div className={styles.actions}><Button variant="destructive" type="submit" disabled={busy||!canReauthenticate(security,password,factor,code)}>Transfer ownership</Button><Button variant="secondary" disabled={busy} onClick={close}>Cancel</Button></div>
    </form>}
  </section>;
}
