import React,{useEffect,useState} from 'react';
import styles from './AccountSettings.module.css';
import { workspaceService } from '../../services/workspaceService.js';
import { mfaService } from '../../services/mfaService.js';
import {Button, Input, SettingGroup, SettingRow} from '../../components/ui/index.jsx';

// This screen renders real account capabilities only. The backend remains
// authoritative for the deletion check and all sensitive mutations.
export default function AccountSettings({user,sessionId,busy,changeEmail,changePassword,securitySettings,exportData,deleteAccount,viewTeams,onInvalidSession}){
  const [email,setEmail]=useState(user.email);
  const [teams,setTeams]=useState(null);
  const [security,setSecurity]=useState(null);
  const [loadError,setLoadError]=useState(false);
  const [securityError,setSecurityError]=useState(false);
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    let active=true;
    setTeams(null);setSecurity(null);setLoadError(false);setSecurityError(false);
    workspaceService.workspaces(sessionId).then(data=>{
      if(!Array.isArray(data?.workspaces))throw new Error('unexpected_response');
      if(active)setTeams(data.workspaces.filter(w=>w.kind==='team'));
    }).catch(err=>{if(active){setLoadError(true);if(err.status===401&&err.message==='invalid_session')onInvalidSession()}});
    mfaService.mfaStatus(sessionId).then(data=>{
      if(typeof data?.enabled!=='boolean'||typeof data.passwordConfigured!=='boolean'||(data.enrollmentAvailable!==undefined&&typeof data.enrollmentAvailable!=='boolean'))throw new Error('unexpected_response');
      if(active)setSecurity(data);
    }).catch(err=>{if(active){setSecurityError(true);if(err.status===401&&err.message==='invalid_session')onInvalidSession()}});
    return()=>{active=false};
  },[sessionId,revision]);
  const nextEmail=email.trim().toLowerCase();
  const teamCount=teams?.length;
  const canEnroll=security?.enrollmentAvailable===true&&security?.passwordConfigured===true;
  const securityDescription=securityError?'Could not load two-factor authentication status.'
    :security===null?'Checking two-factor authentication status…'
    :security.enabled?'Two-factor authentication is enabled.'
    :security.passwordConfigured===false?'Set a BDSPro password before enabling two-factor authentication.'
    :canEnroll?'Add an extra layer of security to your account.'
    :'Two-factor authentication is not enabled. Authenticator setup is currently unavailable.';
  return <div className={styles['account-settings']}>
    <SettingGroup title="Account security">
      <SettingRow title="Email address" description={!user.hasPassword?'Confirm your current mailbox before choosing a new email address.':undefined}
        action={<Button type="submit" form="account-email-form" disabled={busy||(user.hasPassword&&(!nextEmail||nextEmail===user.email))}>Update Email Address</Button>}>
        <form id="account-email-form" className={styles['account-email-form']} onSubmit={e=>{e.preventDefault();if(!user.hasPassword||(nextEmail&&nextEmail!==user.email))changeEmail(nextEmail)}}>
          <Input id="account-email" aria-label="Email address" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} readOnly={!user.hasPassword} disabled={busy}/>
        </form>
      </SettingRow>
      <SettingRow title="Password" description={user.hasPassword?'Change your password.':'Set a password to sign in with your email or username.'}
        action={<Button type="button" variant="secondary" disabled={busy} onClick={changePassword}>{user.hasPassword?'Change Password':'Set Password'}</Button>}/>
      <SettingRow title="Two-factor authentication" description={<span role="status">{securityDescription}</span>}
        action={<Button type="button" variant={canEnroll&&!security?.enabled?'primary':'secondary'} disabled={busy} onClick={securitySettings}>{security?.enabled?'Manage 2FA':canEnroll?'Enable 2FA':'View 2FA Settings'}</Button>}/>
    </SettingGroup>
    <SettingGroup title="Account data">
      <SettingRow title="Export your data" description="Download your BDSPro account information and review recent security activity."
        action={<Button type="button" variant="secondary" disabled={busy} onClick={exportData}>Export Data</Button>}/>
    </SettingGroup>
    <SettingGroup title="Danger zone" tone="danger">
      <SettingRow title="Delete your account" description="Permanently delete your BDSPro account and personal account data."
        action={<Button type="button" variant="danger" disabled={busy||teams===null||teamCount!==0} onClick={deleteAccount}>Delete Account</Button>}>
        {teamCount>0&&<div className={styles['account-info']} role="status">You can only delete your account after you leave all your teams. <Button variant="link" type="button" disabled={busy} onClick={viewTeams}>View Teams</Button></div>}
        {teams===null&&!loadError&&<p role="status">Checking team membership…</p>}
        {loadError&&<div className={styles['account-info']} role="status">Could not check team membership. <Button variant="link" type="button" disabled={busy} onClick={()=>setRevision(v=>v+1)}>Retry</Button></div>}
      </SettingRow>
    </SettingGroup>
  </div>;
}
