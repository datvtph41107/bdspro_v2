import { Form } from '../../../components/ui/Form/index.js';
import { invitationRules } from '../../../core/validation/workspace.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { useResources } from '../../../core/i18n/index.js';
import React,{useState,useEffect} from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField } from '../../../components/ui/Input/index.js';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog/ConfirmDialog.jsx';
import { isSessionInvalid } from '../../../core/http/error.js';
import { mfaService } from '../../../services/mfaService.js';
import TeamReauthentication,{canReauthenticate} from '../components/TeamReauthentication/index.js';
import styles from './TeamMembers.module.css';
export default function TeamMembers({detail,sessionId,busy,perform,change,onInvalidSession}){
  const resources=useResources(),common=resources.common,copy=resources.teams.TeamMembers,roles=resources.roles;
  const owner=detail.role==='owner';
  const [removal,setRemoval]=useState(null);
  const [identifier,setIdentifier]=useState(''),[role,setRole]=useState('viewer'),[target,setTarget]=useState(null);
  const [security,setSecurity]=useState(null),[password,setPassword]=useState(''),[factor,setFactor]=useState('totp'),[code,setCode]=useState('');
  const [securityError,setSecurityError]=useState(false),[securityRevision,setSecurityRevision]=useState(0);
  useEffect(()=>{
    if(!target)return;
    const controller=new AbortController(),signal=controller.signal;
    setSecurity(null);setSecurityError(false);
    mfaService.mfaStatus(sessionId,{signal}).then(value=>{
      if(!signal.aborted)setSecurity(value);
    }).catch(error=>{
      if(signal.aborted)return;
      setSecurityError(true);
      if(isSessionInvalid(error))onInvalidSession();
    });
    return()=>controller.abort();
  },[target,sessionId,securityRevision]);
  const inviteForm=useFormValidation({identifier},invitationRules);
  const mutate=body=>perform(()=>change(body));
  function close(){setTarget(null);setPassword('');setCode('');setSecurity(null);setSecurityError(false);setFactor('totp')}
  return <section className={styles.members}><h2>{copy.members}</h2><p>{copy.manage_the_people_and_roles}</p>
    {owner&&<Form noValidate className={styles.invite} onSubmit={e=>{e.preventDefault();if(busy||!inviteForm.validate())return;void perform(async()=>{await change({action:'invite',identifier:identifier.trim(),role});setIdentifier('');inviteForm.reset()})}}>
      <InputField label={copy.invite_a_registered_account} name="identifier" required value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder={copy.username_or_email} disabled={busy} error={resources.auth.validation[inviteForm.issue('identifier')]||''} onBlur={()=>inviteForm.touch('identifier')}/>
      <InputField as="select" name="role" label={copy.role} value={role} disabled={busy} onChange={e=>setRole(e.target.value)}><option value="viewer">{copy.viewer}</option><option value="editor">{copy.editor}</option></InputField><Button type="submit" disabled={busy}>{copy.invite_member}</Button></Form>}
    {detail.members.map(member=><div className={styles.member} key={member.userID}><div><strong>{member.displayName||member.username||roles.member}</strong><small>{member.username} · {roles[member.role]||member.role}</small></div>{owner&&member.role!=='owner'&&<div className={styles.cardActions}>
      <Button variant="secondary" disabled={busy} onClick={()=>mutate({action:'change_role',targetID:member.userID,role:member.role==='editor'?'viewer':'editor'})}>{copy.make}{roles[member.role==='editor'?'viewer':'editor']}</Button>
      <Button variant="secondary" disabled={busy} onClick={()=>setRemoval(member)}>{copy.remove}</Button>
      <Button variant="secondary" disabled={busy} onClick={()=>{close();setTarget(member)}}>{copy.transfer_ownership}</Button></div>}</div>)}
    {owner&&<section className={styles.extra}><h3>{copy.pending_invitations}</h3>{detail.invitations.length===0?<p>{copy.no_pending_invitations}</p>:detail.invitations.map(i=><div className={styles.member} key={i.id}><span>{i.displayName||i.username} · {roles[i.role]||i.role}</span><Button variant="secondary" disabled={busy} onClick={()=>mutate({action:'revoke_invite',targetID:i.id})}>{copy.cancel_invitation}</Button></div>)}</section>}
    {target&&owner&&<Form className={styles.sensitive} onSubmit={e=>{e.preventDefault();if(busy||!canReauthenticate(security,password,factor,code))return;void perform(async()=>{try{await change({action:'transfer',targetID:target.userID,currentPassword:password,...(security.enabled?{factor,code}:{})});close()}finally{setPassword('');setCode('')}})}}>
      <h3>{copy.transfer_ownership_to}{target.displayName||target.username}?</h3><p>{copy.you_will_become_an_editor}</p><TeamReauthentication {...{security,password,setPassword,factor,setFactor,code,setCode,busy,securityError}} retry={()=>setSecurityRevision(value=>value+1)}/><div className={styles.actions}><Button variant="destructive" type="submit" disabled={busy||!canReauthenticate(security,password,factor,code)}>{copy.transfer_ownership}</Button><Button variant="secondary" disabled={busy} onClick={close}>{common.cancel}</Button></div>
    </Form>}
    {removal&&owner&&<ConfirmDialog
      title={copy.remove_this_member}
      description={removal.displayName||removal.username}
      action={copy.remove}
      busy={busy}
      cancel={()=>setRemoval(null)}
      confirm={()=>{
        const id=removal.userID;
        setRemoval(null);
        void mutate({action:'remove_member',targetID:id});
      }}
    />}
  </section>;
}
