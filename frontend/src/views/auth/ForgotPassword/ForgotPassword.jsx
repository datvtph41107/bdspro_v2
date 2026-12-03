import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Form } from '../../../components/ui/Form/index.js';
import AccountEmailField from '../components/AccountEmailField/index.js';
import { recoveryRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';

export default function ForgotPassword({email,setEmail,busy,submit,back}) {
  const { ForgotPassword: copy, validation } = useResources('auth');
  const form = useFormValidation({ email }, recoveryRules);
  function handleSubmit(event) {
    event.preventDefault();
    if (!busy && form.validate()) return submit(event);
  }
  return <Form noValidate submit={handleSubmit} busy={busy} action={copy.submit} back={back}>
    <AccountEmailField label={copy.email} email={email} onChange={event=>setEmail(event.target.value)}
      onBlur={()=>form.touch('email')} error={validation[form.issue('email')] || ''} busy={busy}/>
  </Form>;
}
