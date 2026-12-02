import { useResources } from '../../../../core/i18n/index.js';
import React from 'react';
import { Button,Input } from '../../../../components/ui/index.jsx';
export default function TeamReauthentication({security,password,setPassword,factor,setFactor,code,setCode,busy}){
  const copy=useResources().teams.TeamReauthentication;
  if(!security)return <p role="status">{copy.checking_account_security}</p>;
  if(!security.passwordConfigured)return <p>{copy.set_a_bdspro_password_in}</p>;
  return <>
    <label>{copy.current_password_required}<Input required type="password" autoComplete="current-password" maxLength={256} value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/></label>
    {security.enabled&&<><label>{factor==='totp'?copy.authenticator_code:copy.recovery_code}<Input required autoComplete="one-time-code" inputMode={factor==='totp'?'numeric':'text'} maxLength={factor==='totp'?6:32} pattern={factor==='totp'?'[0-9]{6}':undefined} value={code} onChange={e=>setCode(factor==='totp'?e.target.value.replace(/[^0-9]/g,''):e.target.value)} disabled={busy}/></label><Button variant="link" disabled={busy} onClick={()=>{setFactor(factor==='totp'?'recovery':'totp');setCode('')}}>{factor==='totp'?copy.use_a_recovery_code:copy.use_authenticator_code}</Button></>}
  </>;
}
export function canReauthenticate(security,password,factor,code){
  return Boolean(security?.passwordConfigured&&password&&(!security.enabled||(factor==='totp'?code.length===6:[26,32].includes(code.length))));
}
