import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Form } from '../../../components/ui/index.jsx';
import AccountEmailField from '../components/AccountEmailField/index.js';

export default function ForgotPassword({email,setEmail,fieldError,setFieldError,busy,submit,back,signIn}) {
  const copy=useResources().auth.ForgotPassword;
  return <Form submit={submit} busy={busy} action={copy.submit} back={back}>
    <AccountEmailField label={copy.email} email={email} onChange={e=>{setEmail(e.target.value);setFieldError('')}} fieldError={fieldError} signIn={signIn} busy={busy}/>
  </Form>;
}
