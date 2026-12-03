import { Form } from '../../../components/ui/Form/index.js';
import { useResources } from '../../../core/i18n/index.js';
import React, {lazy,useEffect,useState} from 'react';
import RuntimeBoundary from '../../../components/ui/RuntimeBoundary/RuntimeBoundary.jsx';
import { isSessionInvalid } from '../../../core/http/error.js';
import { workspaceService } from '../../../services/workspaceService.js';
import { mfaService } from '../../../services/mfaService.js';
import { Button } from '../../../components/ui/Button/index.js';
import { InputField } from '../../../components/ui/Input/index.js';
import { SettingGroup, SettingRow } from '../../../components/ui/Settings/index.js';
import { mailboxEmailRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import styles from './AccountSettings.module.css';
import RegionalSettings from '../../../components/preferences/RegionalSettings/index.js';
import LanguageSetting from '../../../components/preferences/LanguageSetting/index.js';

const AccountDataDialog = lazy(() => import('../AccountDataDialog/index.js'));

export default function AccountSettings({user,sessionId,busy,changeEmail,changePassword,securitySettings,perform,signInAgain,deleteAccount,viewTeams,onInvalidSession}){
  const resources=useResources(),common=resources.common,copy=resources.account.AccountSettings;
  const [email,setEmail]=useState(user.email);
  const [exportOpen,setExportOpen]=useState(false);
  const [teams,setTeams]=useState(null);
  const [security,setSecurity]=useState(null);
  const [loadError,setLoadError]=useState(false);
  const [securityError,setSecurityError]=useState(false);
  const [teamRevision,setTeamRevision]=useState(0);
  const [securityRevision,setSecurityRevision]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    const signal=controller.signal;
    setTeams(null);setLoadError(false);
    workspaceService.workspaces(sessionId,{signal}).then(data=>{
      if(!signal.aborted)setTeams(data.workspaces.filter(w=>w.kind==='team'));
    }).catch(err=>{if(!signal.aborted){setLoadError(true);if(isSessionInvalid(err))onInvalidSession()}});
    return()=>controller.abort();
  },[sessionId,teamRevision]);
  useEffect(()=>{
    const controller=new AbortController(),signal=controller.signal;
    setSecurity(null);setSecurityError(false);
    mfaService.mfaStatus(sessionId,{signal}).then(data=>{
      if(!signal.aborted)setSecurity(data);
    }).catch(err=>{if(!signal.aborted){setSecurityError(true);if(isSessionInvalid(err))onInvalidSession()}});
    return()=>controller.abort();
  },[sessionId,securityRevision]);
  const nextEmail=email.trim().toLowerCase();
  const form=useFormValidation({newEmail:email,currentEmail:user.email},user.hasPassword?mailboxEmailRules:{});
  const teamCount=teams?.length;
  const canEnroll=security?.enrollmentAvailable===true&&security.passwordConfigured;
  const securityDescription=securityError?copy.mfaStatusError
    :security===null?copy.mfaStatusLoading
    :security.enabled?copy.mfaEnabled
    :security.passwordConfigured===false?copy.mfaPasswordRequired
    :canEnroll?copy.mfaDescription
    :copy.mfaUnavailable;
  return <div className={styles.settings}>
    <Form noValidate className={styles.email} onSubmit={e=>{e.preventDefault();if(!busy&&(!user.hasPassword||form.validate()))changeEmail(nextEmail)}}>
      <InputField id="account-email" name="newEmail" label={common.email} type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} readOnly={!user.hasPassword} disabled={busy} error={user.hasPassword&&nextEmail!==user.email?resources.auth.validation[form.issue('newEmail')]||'':''} onBlur={()=>form.touch('newEmail')}/>
      <Button type="submit" disabled={busy||(user.hasPassword&&nextEmail===user.email)}>{copy.updateEmailAction}</Button>
      {!user.hasPassword&&<small>{copy.mailboxVerificationHint}</small>}
    </Form>
    <SettingGroup>
      <LanguageSetting busy={busy}/>
      <RegionalSettings busy={busy}/>
      <SettingRow title={common.password} description={user.hasPassword?copy.passwordDescription:copy.passwordMissingDescription}
        action={<Button variant="secondary" disabled={busy} onClick={changePassword}>{user.hasPassword?copy.changePasswordAction:copy.setPasswordAction}</Button>}/>
      <SettingRow title={copy.mfaTitle} description={<span role="status">{securityDescription}{securityError&&<> <Button variant="link" disabled={busy} onClick={()=>setSecurityRevision(v=>v+1)}>{common.retry}</Button></>}</span>}
        action={<Button variant="secondary" disabled={busy} onClick={securitySettings}>{security?.enabled?copy.manageMFAAction:canEnroll?copy.enableMFAAction:copy.viewMFAAction}</Button>}/>
      <SettingRow title={copy.exportTitle} description={copy.exportDescription}
        action={<Button variant="secondary" disabled={busy} onClick={()=>setExportOpen(true)}>{copy.exportAction}</Button>}/>
      <SettingRow title={copy.deleteTitle} description={copy.deleteDescription}
        action={<Button variant="secondary" disabled={busy||teams===null||teamCount!==0} onClick={deleteAccount}>{copy.deleteAction}</Button>}>
        {teamCount>0&&<div className={styles.info} role="status"><span aria-hidden="true">ⓘ</span>{copy.teamMembershipWarning}<Button variant="link" disabled={busy} onClick={viewTeams}>{copy.viewTeamsAction}</Button></div>}
        {teams===null&&!loadError&&<p role="status">{copy.teamMembershipLoading}</p>}
        {loadError&&<div className={styles.info} role="status">{copy.teamMembershipError}<Button variant="link" disabled={busy} onClick={()=>setTeamRevision(v=>v+1)}>{common.retry}</Button></div>}
      </SettingRow>
    </SettingGroup>
    {exportOpen&&<RuntimeBoundary><AccountDataDialog sessionId={sessionId} userId={user.id} onInvalidSession={onInvalidSession} busy={busy} perform={perform} close={()=>setExportOpen(false)} signInAgain={()=>{setExportOpen(false);signInAgain()}}/></RuntimeBoundary>}
  </div>;
}
