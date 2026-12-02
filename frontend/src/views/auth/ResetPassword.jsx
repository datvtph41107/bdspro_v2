import React from 'react';
import { Button, Input, Form } from '../../components/ui/index.jsx';

export default function ResetPassword({password,setPassword,linkValid,busy,submit,back,forgot}) {
  return <Form submit={submit} busy={busy} disabled={!linkValid} action="Reset Password" back={back}
    after={!linkValid && <Button type="button" variant="link" onClick={forgot}>Request a new reset link</Button>}>
    <label>New password<Input required type="password" minLength={15} maxLength={256} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/><small>Ít nhất 15 ký tự, tối đa 256 byte.</small></label>
  </Form>;
}
