import { isValidFactorCode } from '../../../../core/security/mfa-factor.js';
import { useResources } from '../../../../core/i18n/index.js';
import React from 'react';
import FactorField, { FactorSwitch } from '../../../../components/security/FactorField/index.js';
import { currentPasswordIssue } from '../../../../core/validation/identity.js';
import { useFormValidation } from '../../../../hooks/useFormValidation.js';
import { Button } from '../../../../components/ui/Button/index.js';
import { InputField } from '../../../../components/ui/Input/index.js';
export default function TeamReauthentication({security,password,setPassword,factor,setFactor,code,setCode,busy,securityError,retry}){
  const copy = useResources($ => $.teams.TeamReauthentication);
  const common = useResources($ => $.common);
  const form=useFormValidation({password},{password:currentPasswordIssue});
  if(securityError)return <div><p role="alert">{copy.statusUnavailable}</p><Button variant="secondary" disabled={busy} onClick={retry}>{common.retry}</Button></div>;
  if(!security)return <p role="status">{copy.checking_account_security}</p>;
  if(!security.passwordConfigured)return <p>{copy.set_a_bdspro_password_in}</p>;
  return <>
    <InputField label={copy.current_password_required} name="currentPassword" required type="password" autoComplete="current-password" value={password} disabled={busy} {...form.field('password', e=>setPassword(e.target.value))}/>
    {security.enabled&&<><FactorField factor={factor} name="code" value={code} onChange={setCode} disabled={busy}/><FactorSwitch factor={factor} disabled={busy} variant="link" onChange={next=>{setFactor(next);setCode('')}}/></>}
  </>;
}
export function canReauthenticate(security,password,factor,code){
  return Boolean(security?.passwordConfigured&&!currentPasswordIssue(password)&&(!security.enabled||(isValidFactorCode(factor, code))));
}
