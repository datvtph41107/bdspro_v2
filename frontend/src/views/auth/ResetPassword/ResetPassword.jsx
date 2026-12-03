import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { resetPasswordRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import NewPasswordField from '../../../components/security/NewPasswordField/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { Form } from '../../../components/ui/Form/index.js';

export default function ResetPassword({validation,retry,busy,resetPassword,back,forgot}) {
  const resources=useResources(),copy=resources.auth.ResetPassword,common=resources.common;
  const linkValid=validation==='valid';
  const [password,setPassword]=useState('');
  const form = useFormValidation({ password }, resetPasswordRules);
  async function submit(event) {
    event.preventDefault();
    if (busy || !linkValid || !form.validate()) return;
    const result = await resetPassword(password);
    if (result?.status === 'completed') setPassword('');
  }
  return <Form noValidate submit={submit} busy={busy} disabled={!linkValid} action={copy.reset_password} back={back}
    after={validation==='loading'?<p role="status">{common.loading}</p>:validation==='unavailable'?<Button variant="secondary" disabled={busy} onClick={retry}>{common.retry}</Button>:validation==='invalid'?<Button type="button" variant="link" disabled={busy} onClick={forgot}>{copy.request_a_new_reset_link}</Button>:null}>
    <NewPasswordField label={copy.new_password} value={password} onChange={e=>setPassword(e.target.value)} busy={busy||!linkValid} error={resources.auth.validation[form.issue('password')] || ''} showHint={false} onBlur={()=>form.touch('password')}/>
  </Form>;
}
