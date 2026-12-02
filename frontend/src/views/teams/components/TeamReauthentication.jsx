import React from 'react';
import { Button,Input } from '../../../components/ui/index.jsx';
export default function TeamReauthentication({security,password,setPassword,factor,setFactor,code,setCode,busy}){
  if(!security)return <p role="status">Checking account security…</p>;
  if(!security.passwordConfigured)return <p>Set a BDSPro password in Account before continuing.</p>;
  return <>
    <label>Current password (required)<Input required type="password" autoComplete="current-password" maxLength={256} value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/></label>
    {security.enabled&&<><label>{factor==='totp'?'Authenticator code':'Recovery code'}<Input required autoComplete="one-time-code" inputMode={factor==='totp'?'numeric':'text'} maxLength={factor==='totp'?6:32} pattern={factor==='totp'?'[0-9]{6}':undefined} value={code} onChange={e=>setCode(factor==='totp'?e.target.value.replace(/[^0-9]/g,''):e.target.value)} disabled={busy}/></label><Button variant="link" disabled={busy} onClick={()=>{setFactor(factor==='totp'?'recovery':'totp');setCode('')}}>{factor==='totp'?'Use a recovery code':'Use authenticator code'}</Button></>}
  </>;
}
export function canReauthenticate(security,password,factor,code){
  return Boolean(security?.passwordConfigured&&password&&(!security.enabled||(factor==='totp'?code.length===6:[26,32].includes(code.length))));
}
