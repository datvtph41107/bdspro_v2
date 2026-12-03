import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import NewPasswordField from '../../../components/security/NewPasswordField/index.js';
import { newPasswordIssue } from '../../../core/security/password.js';
import { Button } from '../../../components/ui/Button/index.js';
import { Input } from '../../../components/ui/Input/index.js';
import { Form } from '../../../components/ui/Form/index.js';

export default function ChangePassword({ user, busy, changePassword, back, forgot, stepUp, stepUpDisabled }) {
  const resources=useResources();
  const copy=resources.account.ChangePassword;
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signOutOthers, setSignOutOthers] = useState(true);
  const mismatch=Boolean(confirmPassword&&password!==confirmPassword);

  async function submit(event) {
    event.preventDefault();
    if (busy || stepUpDisabled || !user?.hasPassword || !currentPassword || newPasswordIssue(password) || password !== confirmPassword) return;
    try {
      await changePassword({ currentPassword, password, confirmPassword, signOutOthers });
    } finally {
      setCurrentPassword('');
      setPassword('');
      setConfirmPassword('');
    }
  }

  return <Form submit={submit} busy={busy} disabled={stepUpDisabled || !user?.hasPassword || !currentPassword || Boolean(newPasswordIssue(password)) || password !== confirmPassword} action={copy.update_password} back={back}>
    <p className="identity">{user?.email}</p>
    <label>{copy.current_password}<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} disabled={busy} onChange={e => setCurrentPassword(e.target.value)} /></label>
    <NewPasswordField label={copy.new_password} value={password} onChange={e=>setPassword(e.target.value)} busy={busy}/>
    <label>{copy.confirm_new_password}<Input required type="password" autoComplete="new-password" maxLength={256} value={confirmPassword} aria-invalid={mismatch} aria-describedby={mismatch?'confirm-password-error':undefined} disabled={busy} onChange={e => setConfirmPassword(e.target.value)} />{mismatch&&<small id="confirm-password-error" role="alert">{resources.errors.password_confirmation_mismatch}</small>}</label>
    <label className="choice-label"><Input type="checkbox" checked={signOutOthers} disabled={busy} onChange={e => setSignOutOthers(e.target.checked)} />{copy.sign_out_from_all_other}</label>
    <small>{copy.your_current_session_will_always}</small>
    <Button type="button" variant="link" disabled={busy} onClick={forgot}>{copy.forgot_current_password}</Button>
    {stepUp}
  </Form>;
}
