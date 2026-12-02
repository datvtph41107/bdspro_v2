import React,{useEffect,useState} from 'react';
import {auth} from './api.js';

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
    auth.workspaces(sessionId).then(data=>{
      if(!Array.isArray(data?.workspaces))throw new Error('unexpected_response');
      if(active)setTeams(data.workspaces.filter(w=>w.kind==='team'));
    }).catch(err=>{if(active){setLoadError(true);if(err.status===401&&err.message==='invalid_session')onInvalidSession()}});
    auth.mfaStatus(sessionId).then(data=>{
      if(typeof data?.enabled!=='boolean'||typeof data.passwordConfigured!=='boolean'||(data.enrollmentAvailable!==undefined&&typeof data.enrollmentAvailable!=='boolean'))throw new Error('unexpected_response');
      if(active)setSecurity(data);
    }).catch(err=>{if(active){setSecurityError(true);if(err.status===401&&err.message==='invalid_session')onInvalidSession()}});
    return()=>{active=false};
  },[sessionId,revision]);
  const nextEmail=email.trim().toLowerCase();
  const teamCount=teams?.length;
  return <div className="account-settings">
    <form className="account-email-section" onSubmit={e=>{e.preventDefault();if(!user.hasPassword||(nextEmail&&nextEmail!==user.email))changeEmail(nextEmail)}}>
      <label htmlFor="account-email">Email</label>
      <input id="account-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} readOnly={!user.hasPassword} disabled={busy}/>
      <button className="workspace-primary" type="submit" disabled={busy||(user.hasPassword&&(!nextEmail||nextEmail===user.email))}>Update Email Address</button>
    {!user.hasPassword&&<small>Confirm your current mailbox before choosing a new email address.</small>}
    </form>
    <section className="account-setting-row">
      <div><h3>Password</h3><p>{user.hasPassword?'Change your password.':'Set a password to sign in with your email or username.'}</p></div>
      <button type="button" disabled={busy} onClick={changePassword}>{user.hasPassword?'Change Password':'Set Password'}</button>
    </section>
    <section className="account-setting-row">
      <div><h3>Two-factor authentication</h3>
        <p role="status">{securityError?'Could not load two-factor authentication status.'
          :security===null?'Checking two-factor authentication status…'
          :security.enabled?'Two-factor authentication is enabled.'
          :security.passwordConfigured===false?'Set a BDSPro password before enabling two-factor authentication.'
          :security.enrollmentAvailable===true?'Add an extra layer of security to your account.'
          :'Two-factor authentication is not enabled. Authenticator setup is currently unavailable.'}</p>
      </div>
      <button type="button" disabled={busy} onClick={securitySettings}>{security?.enabled?'Manage 2FA':security?.enrollmentAvailable===true&&security?.passwordConfigured===true?'Enable 2FA':'View 2FA Settings'}</button>
    </section>
    <section className="account-setting-row">
      <div><h3>Export your data</h3><p>Download your BDSPro account information and review recent security activity.</p></div>
      <button type="button" disabled={busy} onClick={exportData}>Export Data</button>
    </section>
    <section className="account-setting-row account-deletion-section">
      <div><h3>Delete your account</h3><p>Permanently delete your BDSPro account and personal account data.</p>
        {teamCount>0&&<div className="account-info" role="status">You can only delete your account after you leave all your teams. <button type="button" disabled={busy} onClick={viewTeams}>View Teams</button></div>}
        {teams===null&&!loadError&&<p role="status">Checking team membership…</p>}
        {loadError&&<div className="account-info" role="status">Could not check team membership. <button type="button" disabled={busy} onClick={()=>setRevision(v=>v+1)}>Retry</button></div>}
      </div>
      <button type="button" className="workspace-delete" disabled={busy||teams===null||teamCount!==0} onClick={deleteAccount}>Delete Account</button>
    </section>
  </div>;
}
