import React from 'react';
import { Form } from '../../components/ui/index.jsx';
import AccountEmailField from './components/AccountEmailField.jsx';

export default function ForgotPassword({email,setEmail,fieldError,setFieldError,busy,submit,back,signIn}) {
  return <Form submit={submit} busy={busy} action="Submit" back={back}>
    <AccountEmailField label="Email" email={email} onChange={e=>{setEmail(e.target.value);setFieldError('')}} fieldError={fieldError} signIn={signIn}/>
  </Form>;
}
