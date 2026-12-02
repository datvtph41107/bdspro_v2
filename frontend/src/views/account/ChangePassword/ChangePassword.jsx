import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Button, Input, Form } from '../../../components/ui/index.jsx';

export default function ChangePassword({ user, busy, changePassword, back, forgot, stepUp, stepUpDisabled }) {
  const copy = useResources().account.ChangePassword;
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signOutOthers, setSignOutOthers] = useState(true);

  async function submit(event) {
    event.preventDefault();
    if (busy || stepUpDisabled || !user?.hasPassword) return;
    try {
      await changePassword({ currentPassword, password, confirmPassword, signOutOthers });
    } finally {
      setCurrentPassword('');
      setPassword('');
      setConfirmPassword('');
    }
  }

  return <Form submit={submit} busy={busy} disabled={stepUpDisabled || !user?.hasPassword || !currentPassword || !password || password !== confirmPassword} action={copy.update_password} back={back}>
    <p className="identity">{user?.email}</p>
    <label>{copy.current_password}<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} disabled={busy} onChange={e => setCurrentPassword(e.target.value)} /></label>
    <label>{copy.new_password}<Input required type="password" autoComplete="new-password" minLength={15} maxLength={256} value={password} disabled={busy} onChange={e => setPassword(e.target.value)} /><small>{copy.at_least_15_characters_maximum}</small></label>
    <label>{copy.confirm_new_password}<Input required type="password" autoComplete="new-password" minLength={15} maxLength={256} value={confirmPassword} disabled={busy} onChange={e => setConfirmPassword(e.target.value)} /></label>
    <label className="choice-label"><Input type="checkbox" checked={signOutOthers} disabled={busy} onChange={e => setSignOutOthers(e.target.checked)} />{copy.sign_out_from_all_other}</label>
    <small>{copy.your_current_session_will_always}</small>
    <Button type="button" variant="link" disabled={busy} onClick={forgot}>{copy.forgot_current_password}</Button>
    {stepUp}
  </Form>;
}
