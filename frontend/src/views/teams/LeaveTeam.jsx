import React,{useEffect,useState} from 'react';
import { Button,Input,Breadcrumb } from '../../components/ui/index.jsx';
import { mfaService } from '../../services/mfaService.js';
import TeamReauthentication,{canReauthenticate} from './components/TeamReauthentication.jsx';
import styles from './Teams.module.css';
export default function LeaveTeam({team,detail,sessionId,busy,perform,leave,back,manageMembers}){
  const owner=team.role==='owner',soleOwner=owner&&detail?.members?.length===1;
  const [confirmation,setConfirmation]=useState(''),[choice,setChoice]=useState('');
  const [security,setSecurity]=useState(null),[password,setPassword]=useState(''),[factor,setFactor]=useState('totp'),[code,setCode]=useState(''),[securityError,setSecurityError]=useState(false);
  useEffect(()=>{
    if(!soleOwner)return;
    let active=true;
    mfaService.mfaStatus(sessionId).then(value=>{if(active)setSecurity(value)}).catch(()=>{if(active)setSecurityError(true)});
    return()=>{active=false};
  },[soleOwner,sessionId]);
  const allowed=owner?soleOwner&&choice==='delete'&&confirmation===team.name&&canReauthenticate(security,password,factor,code):confirmation===team.name;
  function submit(event){
    event.preventDefault();if(!allowed||busy)return;
    void perform(async()=>{
      try{await leave(owner?{action:'leave_and_delete',name:confirmation,currentPassword:password,...(security.enabled?{factor,code}:{})}:{action:'leave'})}
      finally{setPassword('');setCode('')}
    });
  }
  return <section className={styles.leave}>
    <Breadcrumb busy={busy} items={[{label:'Your team',onClick:back},{label:'Leave team'}]}/>
    <h2>{soleOwner?'Leave and delete '+team.name+' team?':'Leave '+team.name+' team?'}</h2>
    <p>Are you sure you want to leave team {team.name}? You can join <Button variant="link" disabled={busy} onClick={back}>multiple teams</Button> with the same account.</p>
    {owner&&!soleOwner?<><p>{detail?'Transfer ownership to another member before leaving this team.':'Team membership must be checked before deleting the team.'}</p><div className={styles.actions}><Button disabled={busy||!detail} onClick={manageMembers}>Manage members</Button><Button variant="secondary" disabled={busy} onClick={back}>Cancel</Button></div></>:
    <form onSubmit={submit}>
      {soleOwner&&<><p>When you leave, the team will also be deleted as you are the only member.</p>
        <fieldset className={styles.options}><legend>What would you like to do with the team's workspace? (required)</legend>
          <label><Input type="radio" name="workspace-disposition" value="keep" disabled/><span>Keep the team's workspaces<small>Not available in the current BDSPro workspace model.</small></span></label>
          <label><Input type="radio" name="workspace-disposition" value="delete" checked={choice==='delete'} onChange={()=>setChoice('delete')} disabled={busy}/><span>Delete workspace<small>Only this team and its pending invitations will be deleted. Your personal workspace is not affected.</small></span></label>
        </fieldset></>}
      <label>Enter team name to confirm (required)<Input required value={confirmation} onChange={e=>setConfirmation(e.target.value)} disabled={busy}/></label>
      {soleOwner&&(securityError?<p role="alert">Could not read account security. Return and try again.</p>:<TeamReauthentication {...{security,password,setPassword,factor,setFactor,code,setCode,busy}}/>)}
      <div className={styles.actions}><Button type="submit" variant="destructive" disabled={busy||!allowed}>{soleOwner?'Leave and Delete Team':'Leave Team'}</Button><Button variant="secondary" disabled={busy} onClick={back}>Cancel</Button></div>
    </form>}
  </section>;
}
