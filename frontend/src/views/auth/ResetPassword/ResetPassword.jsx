import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import NewPasswordField from '../../../components/security/NewPasswordField/index.js';
import { Button, Form } from '../../../components/ui/index.jsx';

export default function ResetPassword({linkValid,busy,resetPassword,back,forgot}) {
  const copy=useResources().auth.ResetPassword;
  const [password,setPassword]=useState('');
  async function submit(event){event.preventDefault();if(busy||!linkValid)return;try{await resetPassword(password)}finally{setPassword('')}}
  return <Form submit={submit} busy={busy} disabled={!linkValid} action={copy.reset_password} back={back}
    after={!linkValid && <Button type="button" variant="link" onClick={forgot}>{copy.request_a_new_reset_link}</Button>}>
    <NewPasswordField label={copy.new_password} value={password} onChange={e=>setPassword(e.target.value)} busy={busy||!linkValid}/>
  </Form>;
}
