import { Form } from '../../../components/ui/Form/index.js';
import { teamConfirmationRules } from '../../../core/validation/workspace.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { formatCopy, useResources } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Radio } from '../../../components/ui/Input/index.js';
import { Breadcrumb } from '../../../components/ui/Breadcrumb/index.js';
import { useMFAStatus } from '../../../hooks/useMFAStatus.js';
import TeamReauthentication,{canReauthenticate} from '../components/TeamReauthentication/index.js';
import styles from './LeaveTeam.module.css';
import teamStyles from '../../../components/team/TeamLayout/index.js';
import { PageFeedback } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React,{useState} from 'react';
import TeamPage from '~/views/teams/TeamPage';

export default function LeaveTeam() {
  return (
    <>
      <PageFeedback/>
      <TeamPage>{({teamId,revision,team,detail,busy,leave,back,navigate}) =>
    <LeaveTeamForm key={teamId+':'+revision} {...{team,detail,busy,leave,back}}
      manageMembers={()=>navigate(routePrivate.teamMembers.id, { teamId })}/>}</TeamPage>
    </>
  );
}

function LeaveTeamForm({team,detail,busy,leave,back,manageMembers}){
  const common = useResources($ => $.common);
  const copy = useResources($ => $.teams.LeaveTeam);
  const owner=team.role==='owner',soleOwner=owner&&detail?.members?.length===1;
  const [confirmation,setConfirmation]=useState(''),[choice,setChoice]=useState('');
  const [password,setPassword]=useState(''),[factor,setFactor]=useState('totp'),[code,setCode]=useState('');
  const {security,securityError,retry,isReady:securityReady}=useMFAStatus({enabled:soleOwner,scopeKey:team.id});
  function retrySecurity(){setPassword('');setCode('');setFactor('totp');retry()}
  const form=useFormValidation({confirmation,teamName:team.name},teamConfirmationRules);
  const allowed=owner?soleOwner&&choice==='delete'&&form.valid&&canReauthenticate(security,password,factor,code):form.valid;
  async function submit(event){
    event.preventDefault();if(!allowed||busy||(owner&&!securityReady()))return;
    const result=await leave(owner?{action:'leave_and_delete',name:confirmation,currentPassword:password,...(security.enabled?{factor,code}:{})}:{action:'leave'},owner?securityReady:undefined);
    if(result.status==='completed'||result.status==='failed'){setPassword('');setCode('')}
  }
  return <section className={styles.leave}>
    <Breadcrumb busy={busy} items={[{label:copy.your_team,onClick:back},{label:copy.leave_team}]}/>
    <h2>{formatCopy(soleOwner?copy.deleteTitle:copy.leaveTitle,{teamName:team.name})}</h2>
    <p>{formatCopy(copy.confirmDescription,{teamName:team.name})}<Button variant="link" disabled={busy} onClick={back}>{copy.multiple_teams}</Button>{copy.with_the_same_account}</p>
    {owner&&!soleOwner?<><p>{detail?copy.transfer_ownership_to_another_member:copy.team_membership_must_be_checked}</p><div className={teamStyles.actions}><Button disabled={busy||!detail} onClick={manageMembers}>{copy.manage_members}</Button><Button variant="secondary" disabled={busy} onClick={back}>{common.cancel}</Button></div></>:
    <Form onSubmit={submit}>
      {soleOwner&&<><p>{copy.when_you_leave_the_team}</p>
        <fieldset className={styles.options}><legend>{copy.what_would_you_like_to}</legend>
          <label><Radio name="workspace-disposition" value="keep" disabled/><span>{copy.keep_the_team_s_workspaces}<small>{copy.not_available_in_the_current}</small></span></label>
          <label><Radio name="workspace-disposition" value="delete" checked={choice==='delete'} onChange={()=>setChoice('delete')} disabled={busy}/><span>{copy.delete_workspace}<small>{copy.only_this_team_and_its}</small></span></label>
        </fieldset></>}
      <InputField label={copy.enter_team_name_to_confirm} name="confirmation" required value={confirmation} disabled={busy} {...form.field('confirmation', e=>setConfirmation(e.target.value))}/>
      {soleOwner&&<TeamReauthentication {...{security,password,setPassword,factor,setFactor,code,setCode,busy,securityError}} retry={retrySecurity}/>}
      <div className={teamStyles.actions}><Button type="submit" variant="destructive" disabled={busy||!allowed}>{soleOwner?copy.leave_and_delete_team:copy.leave_team_2}</Button><Button variant="secondary" disabled={busy} onClick={back}>{common.cancel}</Button></div>
    </Form>}
  </section>;
}
