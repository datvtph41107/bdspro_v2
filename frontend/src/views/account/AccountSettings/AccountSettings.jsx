import { accountSettingsCopy as copy } from '../../../content/account/AccountSettings.js';
import React, {useEffect,useState} from 'react';
import { isSessionInvalid } from '../../../core/http/error.js';
import { workspaceService } from '../../../services/workspaceService.js';
import { mfaService } from '../../../services/mfaService.js';
import { Button, Input, SettingGroup, SettingRow } from '../../../components/ui/index.jsx';
import styles from './AccountSettings.module.css';
import AccountDataDialog from '../AccountDataDialog/index.js';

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
  const securityDescription=securityError?copy.could_not_load_two_factor
    :security===null?copy.checking_two_factor_authentication_status
    :security.enabled?copy.two_factor_authentication_is_enabled
    :security.passwordConfigured===false?copy.set_a_bdspro_password_before
    :canEnroll?copy.add_an_extra_layer_of
    :copy.authenticator_setup_is_currently_unavailable;
  return <div className={styles.settings}>
    <form className={styles.email} onSubmit={e=>{e.preventDefault();if(!user.hasPassword||(nextEmail&&nextEmail!==user.email))changeEmail(nextEmail)}}>
      <label htmlFor="account-email">{copy.email}</label>
      <Input id="account-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} readOnly={!user.hasPassword} disabled={busy}/>
      <Button type="submit" disabled={busy||(user.hasPassword&&(!nextEmail||nextEmail===user.email))}>{copy.update_email_address}</Button>
      {!user.hasPassword&&<small>{copy.confirm_your_current_mailbox_before}</small>}
    </form>
    <SettingGroup>
      <SettingRow title={copy.password} description={user.hasPassword?copy.change_your_password:copy.set_a_password_to_sign}
        action={<Button variant="secondary" disabled={busy} onClick={changePassword}>{user.hasPassword?copy.change_password:copy.set_password}</Button>}/>
      <SettingRow title={copy.two_factor_authentication} description={<span role="status">{securityDescription}</span>}
        action={<Button variant="secondary" disabled={busy} onClick={securitySettings}>{security?.enabled?copy.manage_2fa:canEnroll?copy.enable_2fa:copy.view_2fa_settings}</Button>}/>
      <SettingRow title={copy.export_your_data} description={copy.take_offline_backups_of_your}
        action={<Button variant="secondary" disabled={busy} onClick={()=>setExportOpen(true)}>{copy.export_data}</Button>}/>
      <SettingRow title={copy.delete_your_account} description={copy.permanently_delete_your_bdspro_data}
        action={<Button variant="secondary" disabled={busy||teams===null||teamCount!==0} onClick={deleteAccount}>{copy.delete_account}</Button>}>
        {teamCount>0&&<div className={styles.info} role="status"><span aria-hidden="true">ⓘ</span>{copy.you_can_only_delete_your}<Button variant="link" disabled={busy} onClick={viewTeams}>{copy.view_teams}</Button></div>}
        {teams===null&&!loadError&&<p role="status">{copy.checking_team_membership}</p>}
        {loadError&&<div className={styles.info} role="status">{copy.could_not_check_team_membership}<Button variant="link" disabled={busy} onClick={()=>setRevision(v=>v+1)}>{copy.retry}</Button></div>}
      </SettingRow>
    </SettingGroup>
    {exportOpen&&<AccountDataDialog sessionId={sessionId} busy={busy} perform={perform} close={()=>setExportOpen(false)} signInAgain={()=>{setExportOpen(false);signInAgain()}}/>}
  </div>;
}
