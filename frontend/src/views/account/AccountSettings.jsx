import React, {useEffect,useState} from 'react';
import { isSessionInvalid } from '../../core/http/error.js';
import { workspaceService } from '../../services/workspaceService.js';
import { mfaService } from '../../services/mfaService.js';
import { Button, Input, SettingGroup, SettingRow } from '../../components/ui/index.jsx';
import styles from './AccountSettings.module.css';
import AccountDataDialog from './AccountDataDialog.jsx';

export default function AccountSettings({user,sessionId,busy,changeEmail,changePassword,securitySettings,perform,signInAgain,deleteAccount,viewTeams,onInvalidSession}){
  const [email,setEmail]=useState(user.email);
  const [exportOpen,setExportOpen]=useState(false);
  const [teams,setTeams]=useState(null);
  const [security,setSecurity]=useState(null);
  const [loadError,setLoadError]=useState(false);
  const [securityError,setSecurityError]=useState(false);
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    let active=true;
    setTeams(null);setSecurity(null);setLoadError(false);setSecurityError(false);
    workspaceService.workspaces(sessionId).then(data=>{
      if(active)setTeams(data.workspaces.filter(w=>w.kind==='team'));
    }).catch(err=>{if(active){setLoadError(true);if(isSessionInvalid(err))onInvalidSession()}});
    mfaService.mfaStatus(sessionId).then(data=>{
      if(active)setSecurity(data);
    }).catch(err=>{if(active){setSecurityError(true);if(isSessionInvalid(err))onInvalidSession()}});
    return()=>{active=false};
  },[sessionId,revision]);
  const nextEmail=email.trim().toLowerCase();
  const teamCount=teams?.length;
  const canEnroll=security?.enrollmentAvailable===true&&security.passwordConfigured;
  const securityDescription=securityError?'Could not load two-factor authentication status.'
    :security===null?'Checking two-factor authentication status…'
    :security.enabled?'Two-factor authentication is enabled.'
    :security.passwordConfigured===false?'Set a BDSPro password before enabling two-factor authentication.'
    :canEnroll?'Add an extra layer of security to your account by enabling two-factor authentication.'
    :'Authenticator setup is currently unavailable.';
  return <div className={styles.settings}>
    <form className={styles.email} onSubmit={e=>{e.preventDefault();if(!user.hasPassword||(nextEmail&&nextEmail!==user.email))changeEmail(nextEmail)}}>
      <label htmlFor="account-email">Email</label>
      <Input id="account-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} readOnly={!user.hasPassword} disabled={busy}/>
      <Button type="submit" disabled={busy||(user.hasPassword&&(!nextEmail||nextEmail===user.email))}>Update Email Address</Button>
      {!user.hasPassword&&<small>Confirm your current mailbox before choosing a new email address.</small>}
    </form>
    <SettingGroup>
      <SettingRow title="Password" description={user.hasPassword?'Change your password.':'Set a password to sign in with your email or username.'}
        action={<Button variant="secondary" disabled={busy} onClick={changePassword}>{user.hasPassword?'Change Password':'Set Password'}</Button>}/>
      <SettingRow title="Two-factor authentication" description={<span role="status">{securityDescription}</span>}
        action={<Button variant="secondary" disabled={busy} onClick={securitySettings}>{security?.enabled?'Manage 2FA':canEnroll?'Enable 2FA':'View 2FA Settings'}</Button>}/>
      <SettingRow title="Export your data" description="Take offline backups of your account data."
        action={<Button variant="secondary" disabled={busy} onClick={()=>setExportOpen(true)}>Export Data</Button>}/>
      <SettingRow title="Delete your account" description="Permanently delete your BDSPro data."
        action={<Button variant="secondary" disabled={busy||teams===null||teamCount!==0} onClick={deleteAccount}>Delete Account</Button>}>
        {teamCount>0&&<div className={styles.info} role="status"><span aria-hidden="true">ⓘ</span> You can only delete your account after you leave all your teams. <Button variant="link" disabled={busy} onClick={viewTeams}>View Teams</Button></div>}
        {teams===null&&!loadError&&<p role="status">Checking team membership…</p>}
        {loadError&&<div className={styles.info} role="status">Could not check team membership. <Button variant="link" disabled={busy} onClick={()=>setRevision(v=>v+1)}>Retry</Button></div>}
      </SettingRow>
    </SettingGroup>
    {exportOpen&&<AccountDataDialog sessionId={sessionId} busy={busy} perform={perform} close={()=>setExportOpen(false)} signInAgain={()=>{setExportOpen(false);signInAgain()}}/>}
  </div>;
}
