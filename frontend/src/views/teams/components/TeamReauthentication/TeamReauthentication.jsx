import { factorInput, normalizeFactorCode, isValidFactorCode } from '../../../../core/security/mfa-factor.js';
import { useResources } from '../../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../../../components/ui/Button/index.js';
import { Input } from '../../../../components/ui/Input/index.js';
export default function TeamReauthentication({security,password,setPassword,factor,setFactor,code,setCode,busy,securityError,retry}){
  const resources=useResources(),copy=resources.teams.TeamReauthentication;
  if(securityError)return <div><p role="alert">{copy.statusUnavailable}</p><Button variant="secondary" disabled={busy} onClick={retry}>{resources.common.retry}</Button></div>;
  if(!security)return <p role="status">{copy.checking_account_security}</p>;
  if(!security.passwordConfigured)return <p>{copy.set_a_bdspro_password_in}</p>;
  return <>
    <label>{copy.current_password_required}<Input required type="password" autoComplete="current-password" maxLength={256} value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/></label>
    {security.enabled&&<><label>{factor==='totp'?copy.authenticator_code:copy.recovery_code}<Input required autoComplete="one-time-code" {...factorInput(factor)}   value={code} onChange={e=>setCode(normalizeFactorCode(factor, e.target.value))} disabled={busy}/></label><Button variant="link" disabled={busy} onClick={()=>{setFactor(factor==='totp'?'recovery':'totp');setCode('')}}>{factor==='totp'?copy.use_a_recovery_code:copy.use_authenticator_code}</Button></>}
  </>;
}
export function canReauthenticate(security,password,factor,code){
  return Boolean(security?.passwordConfigured&&password&&(!security.enabled||(isValidFactorCode(factor, code))));
}
