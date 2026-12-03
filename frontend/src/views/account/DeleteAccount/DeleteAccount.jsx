import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Input } from '../../../components/ui/Input/index.js';
import { Form } from '../../../components/ui/Form/index.js';

export default function DeleteAccount({ user, busy, deleteAccount, back, forgot, workspaces, stepUp, stepUpDisabled }) {
  const copy = useResources('account', 'DeleteAccount');
  const [currentPassword, setCurrentPassword] = useState('');
  const [email, setEmail] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const allowed = Boolean(user?.hasPassword && currentPassword && confirmed && email.trim().toLowerCase() === user.email && !stepUpDisabled);

  async function submit(event) {
    event.preventDefault();
    if (busy || !allowed) return;
    try {
      await deleteAccount({ currentPassword, email, confirmed });
    } finally {
      setCurrentPassword('');
    }
  }

  return <Form submit={submit} busy={busy} disabled={!allowed} action={copy.permanently_delete_account} variant="danger" back={back}>
    <p>{copy.account}{user?.email}{copy.this_permanently_deletes_your_profile}</p>
    {!user?.hasPassword ? <>
      <p>{copy.set_a_bdspro_password_before}</p>
      <Button type="button" variant="secondary" disabled={busy} onClick={forgot}>{copy.set_password}</Button>
    </> : <>
      <label>{copy.current_password}<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} disabled={busy} onChange={e => setCurrentPassword(e.target.value)} /></label>
      <label>{copy.type_your_email_to_confirm}<Input required type="email" value={email} disabled={busy} onChange={e => setEmail(e.target.value)} /></label>
      <label className="choice-label"><Input type="checkbox" checked={confirmed} disabled={busy} onChange={e => setConfirmed(e.target.checked)} />{copy.i_understand_this_cannot_be}</label>
      <Button type="button" variant="secondary" disabled={busy} onClick={workspaces}>{copy.review_teams_and_workspaces}</Button>
      {stepUp}
    </>}
  </Form>;
}
