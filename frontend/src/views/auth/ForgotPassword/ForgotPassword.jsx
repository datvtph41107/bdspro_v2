import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Form } from '../../../components/ui/Form/index.js';
import AccountEmailField from '../components/AccountEmailField/index.js';

export default function ForgotPassword({email,setEmail,busy,submit,back}) {
  const copy=useResources('auth', 'ForgotPassword');
  return <Form submit={submit} busy={busy} action={copy.submit} back={back}>
    <AccountEmailField label={copy.email} email={email} onChange={e=>setEmail(e.target.value)} busy={busy}/>
  </Form>;
}
