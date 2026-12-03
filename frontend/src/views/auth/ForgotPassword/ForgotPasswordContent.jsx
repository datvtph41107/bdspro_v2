import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { InputField } from '../../../components/ui/Input/index.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';
import { recoveryRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';

export default function ForgotPassword({email,setEmail,busy,submit,back}) {
  const { ForgotPassword: copy } = useResources('auth');
  const form = useFormValidation({ email }, recoveryRules);
  function handleSubmit(event) {
    event.preventDefault();
    if (!busy && form.validate()) return submit(event);
  }
  return <Form noValidate onSubmit={handleSubmit} className="stack" aria-busy={busy}>
    <InputField name="email" required type="email" autoComplete="email" label={copy.email} value={email} onChange={event=>setEmail(event.target.value)}
      {...form.field('email')} disabled={busy}/>
    <FormActions submitLabel={copy.submit} busy={busy} onBack={back}/>
  </Form>;
}
