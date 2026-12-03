import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { changePasswordRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import NewPasswordField from '../../../components/security/NewPasswordField/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { Input, InputField } from '../../../components/ui/Input/index.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';

export default function ChangePassword({ user, busy, changePassword, back, forgot, stepUp, stepUpDisabled }) {
  const resources=useResources();
  const copy=resources.account.ChangePassword;
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signOutOthers, setSignOutOthers] = useState(true);
  const form = useFormValidation({ currentPassword, password, confirmPassword }, changePasswordRules);
  const error = name => resources.auth.validation[form.issue(name)] || '';

  async function submit(event) {
    event.preventDefault();
    if (busy || stepUpDisabled || !user?.hasPassword || !form.validate()) return;
    try {
      await changePassword({ currentPassword, password, confirmPassword, signOutOthers });
    } finally {
      setCurrentPassword('');
      setPassword('');
      setConfirmPassword('');
    }
  }

  return <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <p className="identity">{user?.email}</p>
    <InputField label={copy.current_password} name="currentPassword" required type="password" autoComplete="current-password" value={currentPassword} disabled={busy} error={error('currentPassword')} onBlur={()=>form.touch('currentPassword')} onChange={e=>setCurrentPassword(e.target.value)}/>
    <NewPasswordField label={copy.new_password} name="password" value={password} onChange={e=>setPassword(e.target.value)} busy={busy} error={error('password')} showHint={false} reveal onBlur={()=>form.touch('password')}/>
    <InputField label={copy.confirm_new_password} name="confirmPassword" required type="password" autoComplete="new-password" value={confirmPassword} disabled={busy} error={error('confirmPassword')} onBlur={()=>form.touch('confirmPassword')} onChange={e=>setConfirmPassword(e.target.value)}/>
    <label className="choice-label"><Input type="checkbox" checked={signOutOthers} disabled={busy} onChange={e => setSignOutOthers(e.target.checked)} />{copy.sign_out_from_all_other}</label>
    <small>{copy.your_current_session_will_always}</small>
    <Button type="button" variant="link" disabled={busy} onClick={forgot}>{copy.forgot_current_password}</Button>
    {stepUp}
    <FormActions submitLabel={copy.update_password} busy={busy} disabled={stepUpDisabled || !user?.hasPassword} onBack={back}/>
  </Form>;
}
