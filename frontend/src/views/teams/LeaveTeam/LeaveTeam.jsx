import { Form } from '../../../components/ui/Form/index.js';
import { teamConfirmationRules } from '../../../core/validation/workspace.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { formatCopy } from '../../../core/i18n/format.js';
import { useResources } from '../../../core/i18n/index.js';
import React,{useEffect,useState} from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField, Radio } from '../../../components/ui/Input/index.js';
import { Breadcrumb } from '../../../components/ui/Breadcrumb/index.js';
import { isSessionInvalid } from '../../../core/http/error.js';
import { mfaService } from '../../../services/mfaService.js';
import TeamReauthentication,{canReauthenticate} from '../components/TeamReauthentication/index.js';
import styles from './LeaveTeam.module.css';
export default function LeaveTeam({team,detail,sessionId,busy,perform,leave,back,manageMembers,onInvalidSession}){
  const resources=useResources(),common=resources.common,copy=resources.teams.LeaveTeam;
  const owner=team.role==='owner',soleOwner=owner&&detail?.members?.length===1;
  const [confirmation,setConfirmation]=useState(''),[choice,setChoice]=useState('');
  const [security,setSecurity]=useState(null),[password,setPassword]=useState(''),[factor,setFactor]=useState('totp'),[code,setCode]=useState(''),[securityError,setSecurityError]=useState(false);
  const [securityRevision,setSecurityRevision]=useState(0);
  useEffect(()=>{
    if(!soleOwner)return;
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
  },[soleOwner,sessionId,securityRevision]);
  const form=useFormValidation({confirmation,teamName:team.name},teamConfirmationRules);
  const allowed=owner?soleOwner&&choice==='delete'&&confirmation===team.name&&canReauthenticate(security,password,factor,code):confirmation===team.name;
  function submit(event){
    event.preventDefault();if(!allowed||busy)return;
    void perform(async()=>{
      try{await leave(owner?{action:'leave_and_delete',name:confirmation,currentPassword:password,...(security.enabled?{factor,code}:{})}:{action:'leave'})}
      finally{setPassword('');setCode('')}
    });
  }
  return <section className={styles.leave}>
    <Breadcrumb busy={busy} items={[{label:copy.your_team,onClick:back},{label:copy.leave_team}]}/>
    <h2>{formatCopy(soleOwner?copy.deleteTitle:copy.leaveTitle,{teamName:team.name})}</h2>
    <p>{formatCopy(copy.confirmDescription,{teamName:team.name})}<Button variant="link" disabled={busy} onClick={back}>{copy.multiple_teams}</Button>{copy.with_the_same_account}</p>
    {owner&&!soleOwner?<><p>{detail?copy.transfer_ownership_to_another_member:copy.team_membership_must_be_checked}</p><div className={styles.actions}><Button disabled={busy||!detail} onClick={manageMembers}>{copy.manage_members}</Button><Button variant="secondary" disabled={busy} onClick={back}>{common.cancel}</Button></div></>:
    <Form onSubmit={submit}>
      {soleOwner&&<><p>{copy.when_you_leave_the_team}</p>
        <fieldset className={styles.options}><legend>{copy.what_would_you_like_to}</legend>
          <label><Radio name="workspace-disposition" value="keep" disabled/><span>{copy.keep_the_team_s_workspaces}<small>{copy.not_available_in_the_current}</small></span></label>
          <label><Radio name="workspace-disposition" value="delete" checked={choice==='delete'} onChange={()=>setChoice('delete')} disabled={busy}/><span>{copy.delete_workspace}<small>{copy.only_this_team_and_its}</small></span></label>
        </fieldset></>}
      <InputField label={copy.enter_team_name_to_confirm} name="confirmation" required value={confirmation} onChange={e=>setConfirmation(e.target.value)} disabled={busy} error={resources.auth.validation[form.issue('confirmation')]||''} onBlur={()=>form.touch('confirmation')}/>
      {soleOwner&&<TeamReauthentication {...{security,password,setPassword,factor,setFactor,code,setCode,busy,securityError}} retry={()=>setSecurityRevision(value=>value+1)}/>}
      <div className={styles.actions}><Button type="submit" variant="destructive" disabled={busy||!allowed}>{soleOwner?copy.leave_and_delete_team:copy.leave_team_2}</Button><Button variant="secondary" disabled={busy} onClick={back}>{common.cancel}</Button></div>
    </Form>}
  </section>;
}
