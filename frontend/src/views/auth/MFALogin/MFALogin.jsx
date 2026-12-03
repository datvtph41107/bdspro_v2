import { factorInput, normalizeFactorCode, isValidFactorCode } from '../../../core/security/mfa-factor.js';
import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Input } from '../../../components/ui/Input/index.js';

export default function MFALogin({verifyFactor,clearFailure,busy,mfaLogin,now,navigate}) {
  const copy=useResources('auth', 'MFALogin');
  const [factor,setFactor]=useState('totp');
  const [code,setCode]=useState('');
  const disabled=busy||!mfaLogin||now>=mfaLogin.deadline||!isValidFactorCode(factor,code);
  async function submit(event){
    event.preventDefault();
    if(disabled)return;
    try{await verifyFactor({factor,code})}finally{setCode('')}
  }
  return <form onSubmit={submit} className="stack" aria-busy={busy}>
    <label>{factor==='totp'?copy.authenticator_code:copy.recovery_code}
      <Input required type="text" name="mfaCode" autoComplete="one-time-code" {...factorInput(factor)}
        value={code} disabled={busy} onChange={e=>setCode(normalizeFactorCode(factor,e.target.value))}/>
    </label>
    <small>{factor==='totp'?copy.enter_the_six_digit_code:copy.use_one_of_the_recovery}</small>
    <Button type="submit" disabled={disabled}>{busy?copy.verifying:copy.verify_and_sign_in}</Button>
    <Button type="button" variant="secondary" disabled={busy} onClick={()=>{setFactor(factor==='totp'?'recovery':'totp');setCode('');clearFailure()}}>{factor==='totp'?copy.use_a_recovery_code:copy.use_authenticator_code}</Button>
    <Button type="button" variant="link" disabled={busy} onClick={()=>navigate('login')}>{copy.cancel_and_sign_in_again}</Button>
    <small>{copy.refreshing_or_leaving_this_page}</small>
  </form>;
}
