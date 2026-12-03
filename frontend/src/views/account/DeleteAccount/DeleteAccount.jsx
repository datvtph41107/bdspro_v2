import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { deleteAccountRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { Button } from '../../../components/ui/Button/index.js';
import { Input, InputField } from '../../../components/ui/Input/index.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';

export default function DeleteAccount({ user, busy, deleteAccount, back, forgot, workspaces, stepUp, stepUpDisabled }) {
  const copy = useResources('account', 'DeleteAccount');
  const [currentPassword, setCurrentPassword] = useState('');
  const [email, setEmail] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const validation = useResources('auth', 'validation');
  const form = useFormValidation({ currentPassword, email, currentEmail: user?.email }, deleteAccountRules);
  const error = name => validation[form.issue(name)] || '';
  const allowed = Boolean(user?.hasPassword && confirmed && !stepUpDisabled);

  async function submit(event) {
    event.preventDefault();
    if (busy || !allowed || !form.validate()) return;
    try {
      await deleteAccount({ currentPassword, email, confirmed });
    } finally {
      setCurrentPassword('');
    }
  }

  return <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <p>{copy.account}{user?.email}{copy.this_permanently_deletes_your_profile}</p>
    {!user?.hasPassword ? <>
      <p>{copy.set_a_bdspro_password_before}</p>
      <Button type="button" variant="secondary" disabled={busy} onClick={forgot}>{copy.set_password}</Button>
    </> : <>
      <InputField label={copy.current_password} name="currentPassword" required type="password" autoComplete="current-password" value={currentPassword} disabled={busy} error={error('currentPassword')} onBlur={()=>form.touch('currentPassword')} onChange={e=>setCurrentPassword(e.target.value)}/>
      <InputField label={copy.type_your_email_to_confirm} name="email" required type="email" value={email} disabled={busy} error={error('email')} onBlur={()=>form.touch('email')} onChange={e=>setEmail(e.target.value)}/>
      <label className="choice-label"><Input type="checkbox" checked={confirmed} disabled={busy} onChange={e => setConfirmed(e.target.checked)} />{copy.i_understand_this_cannot_be}</label>
      <Button type="button" variant="secondary" disabled={busy} onClick={workspaces}>{copy.review_teams_and_workspaces}</Button>
      {stepUp}
    </>}
    <FormActions submitLabel={copy.permanently_delete_account} variant="danger" busy={busy} disabled={!allowed} onBack={back}/>
  </Form>;
}
