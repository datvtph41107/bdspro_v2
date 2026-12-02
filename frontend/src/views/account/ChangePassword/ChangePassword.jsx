import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button, Input, Form } from '../../../components/ui/index.jsx';

export default function ChangePassword({user,currentPassword,setCurrentPassword,password,setPassword,confirmPassword,setConfirmPassword,signOutOthers,setSignOutOthers,busy,submit,back,navigate,setEmail,stepUp,stepUpDisabled}) {
  const copy=useResources().account.ChangePassword;
  return <Form submit={submit} busy={busy} disabled={stepUpDisabled} action={copy.update_password} back={back}><>
                <p className="identity">{user?.email}</p>
                <label>{copy.current_password}<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></label>
                <label>{copy.new_password}<Input required type="password" autoComplete="new-password" minLength={15} maxLength={256} value={password} onChange={e => setPassword(e.target.value)} /><small>{copy.at_least_15_characters_maximum}</small></label>
                <label>{copy.confirm_new_password}<Input required type="password" autoComplete="new-password" minLength={15} maxLength={256} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></label>
                <label className="choice-label"><Input type="checkbox" checked={signOutOthers} onChange={e => setSignOutOthers(e.target.checked)} />{copy.sign_out_from_all_other}</label>
                <small>{copy.your_current_session_will_always}</small>
                <Button type="button" variant="link" disabled={busy} onClick={() => { navigate('forgot'); setEmail(user?.email || ''); }}>{copy.forgot_current_password}</Button>
              </>{stepUp}</Form>;
}
