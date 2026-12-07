import { Form } from '../../../components/ui/Form/index.js';
import { invitationRules } from '../../../core/validation/workspace.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField } from '../../../components/ui/Input/index.js';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog/index.js';
import { useMFAStatus } from '../../../hooks/useMFAStatus.ts';
import TeamReauthentication,{canReauthenticate} from '../components/TeamReauthentication/index.js';
import styles from './TeamMembers.module.css';
import teamStyles from '../../../components/team/TeamLayout/index.js';
import { PageFeedback } from '~/layouts/PageFrame';
import React,{useState} from 'react';
import TeamPage from '~/views/teams/TeamPage';

export default function TeamMembers() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({teamId,detail,busy,change}) =>
    <TeamMembersPanel key={teamId} {...{detail,busy,change}}/>}</TeamPage>
    </>
  );
}

function TeamMembersPanel({detail,busy,change}){
  const common = useResources($ => $.common);
  const copy = useResources($ => $.teams.TeamMembers);
  const roles = useResources($ => $.roles);
  const owner=detail.role==='owner';
  const [removal,setRemoval]=useState(null);
  const [identifier,setIdentifier]=useState(''),[role,setRole]=useState('viewer'),[target,setTarget]=useState(null);
  const [password,setPassword]=useState(''),[factor,setFactor]=useState('totp'),[code,setCode]=useState('');
  // Confirmations and factor drafts belong to the detail that admitted them.
  const activeTarget=target?.detail===detail?detail.members.find(member=>member.userID===target.id&&member.role!=='owner'):null;
  const activeRemoval=removal?.detail===detail?detail.members.find(member=>member.userID===removal.id&&member.role!=='owner'):null;
  const {data:security,failure:securityError,refresh:retry,isReady:securityReady}=useMFAStatus({enabled:Boolean(activeTarget&&owner),scopeKey:activeTarget?.userID});
  function retrySecurity(){setPassword('');setCode('');setFactor('totp');retry()}
  const inviteForm=useFormValidation({identifier},invitationRules);
  function close(){setTarget(null);setPassword('');setCode('');setFactor('totp')}
  return <section className={styles.members}><h2 className={teamStyles.title}>{copy.members}</h2><p className={teamStyles.subtitle}>{copy.manage_the_people_and_roles}</p>
    {owner&&<Form noValidate className={styles.invite} onSubmit={async e=>{e.preventDefault();if(busy||!inviteForm.validate())return;const result=await change({action:'invite',identifier:identifier.trim(),role});if(result.status==='completed'){setIdentifier('');inviteForm.reset()}}}>
      <InputField label={copy.invite_a_registered_account} required placeholder={copy.username_or_email} disabled={busy} {...inviteForm.field('identifier', e=>setIdentifier(e.target.value))}/>
      <InputField as="select" name="role" label={copy.role} value={role} disabled={busy} onChange={e=>setRole(e.target.value)}><option value="viewer">{roles.viewer}</option><option value="editor">{roles.editor}</option></InputField><Button type="submit" disabled={busy}>{copy.invite_member}</Button></Form>}
    {detail.members.map(member=><div className={teamStyles.member} key={member.userID}><div><strong>{member.displayName||member.username||roles.member}</strong><small>{member.username} · {roles[member.role]||member.role}</small></div>{owner&&member.role!=='owner'&&<div className={teamStyles.cardActions}>
      <Button variant="secondary" disabled={busy} onClick={()=>change({action:'change_role',targetID:member.userID,role:member.role==='editor'?'viewer':'editor'})}>{copy.make}{roles[member.role==='editor'?'viewer':'editor']}</Button>
      <Button variant="secondary" disabled={busy} onClick={()=>setRemoval({id:member.userID,detail})}>{copy.remove}</Button>
      <Button variant="secondary" disabled={busy} onClick={()=>{close();setTarget({id:member.userID,detail})}}>{copy.transfer_ownership}</Button></div>}</div>)}
    {owner&&<section className={teamStyles.extra}><h3 className={teamStyles.sectionTitle}>{copy.pending_invitations}</h3>{detail.invitations.length===0?<p>{copy.no_pending_invitations}</p>:detail.invitations.map(i=><div className={teamStyles.member} key={i.id}><span>{i.displayName||i.username} · {roles[i.role]||i.role}</span><Button variant="secondary" disabled={busy} onClick={()=>change({action:'revoke_invite',targetID:i.id})}>{copy.cancel_invitation}</Button></div>)}</section>}
    {activeTarget&&owner&&<Form className={styles.sensitive} onSubmit={async e=>{e.preventDefault();if(busy||!securityReady()||!canReauthenticate(security,password,factor,code))return;const result=await change({action:'transfer',targetID:activeTarget.userID,currentPassword:password,...(security.enabled?{factor,code}:{})},securityReady);if(result.status==='completed')close();else if(result.status==='failed'){setPassword('');setCode('')}}}>
      <h3 className={teamStyles.sectionTitle}>{copy.transfer_ownership_to}{activeTarget.displayName||activeTarget.username}?</h3><p>{copy.you_will_become_an_editor}</p><TeamReauthentication {...{security,password,setPassword,factor,setFactor,code,setCode,busy,securityError}} retry={retrySecurity}/><div className={teamStyles.actions}><Button variant="destructive" type="submit" disabled={busy||!canReauthenticate(security,password,factor,code)}>{copy.transfer_ownership}</Button><Button variant="secondary" disabled={busy} onClick={close}>{common.cancel}</Button></div>
    </Form>}
    {activeRemoval&&owner&&<ConfirmDialog
      title={copy.remove_this_member}
      description={activeRemoval.displayName||activeRemoval.username}
      action={copy.remove}
      busy={busy}
      cancel={()=>setRemoval(null)}
      confirm={()=>{
        const id=activeRemoval.userID;
        setRemoval(null);
        void change({action:'remove_member',targetID:id});
      }}
    />}
  </section>;
}
