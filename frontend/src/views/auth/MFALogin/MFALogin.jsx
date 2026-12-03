import { Form } from '../../../components/ui/Form/index.js';
import { factorIssue } from '../../../core/security/mfa-factor.js';
import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import FactorField from '../../../components/security/FactorField/index.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';

export default function MFALogin({verifyFactor,clearFailure,busy,mfaLogin,now,navigate}) {
  const copy=useResources('auth', 'MFALogin');
  const [factor,setFactor]=useState('totp');
  const [code,setCode]=useState('');
  const validation=useResources('auth','validation');
  const form=useFormValidation({code},{code:value=>factorIssue(factor,value)});
  const disabled=busy||!mfaLogin||now>=mfaLogin.deadline;
  async function submit(event){
    event.preventDefault();
    if(disabled||Date.now()>=mfaLogin.deadline||!form.validate())return;
    try{await verifyFactor({factor,code})}finally{setCode('')}
  }
  return <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <FactorField factor={factor} label={factor==='totp'?copy.authenticator_code:copy.recovery_code} name="mfaCode"
      value={code} disabled={busy} onChange={setCode} error={validation[form.issue('code')]||''} onBlur={()=>form.touch('code')}/>
    <small>{factor==='totp'?copy.enter_the_six_digit_code:copy.use_one_of_the_recovery}</small>
    <Button type="submit" disabled={disabled}>{busy?copy.verifying:copy.verify_and_sign_in}</Button>
    <Button type="button" variant="secondary" disabled={busy} onClick={()=>{setFactor(factor==='totp'?'recovery':'totp');setCode('');form.reset();clearFailure()}}>{factor==='totp'?copy.use_a_recovery_code:copy.use_authenticator_code}</Button>
    <Button type="button" variant="link" disabled={busy} onClick={()=>navigate('login')}>{copy.cancel_and_sign_in_again}</Button>
    <small>{copy.refreshing_or_leaving_this_page}</small>
  </Form>;
}
