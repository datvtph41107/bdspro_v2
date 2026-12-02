import React from 'react';
import { Button, Input, Form } from '../../components/ui/index.jsx';

export default function ChangePassword({user,currentPassword,setCurrentPassword,password,setPassword,confirmPassword,setConfirmPassword,signOutOthers,setSignOutOthers,busy,submit,back,navigate,setEmail,stepUp,stepUpDisabled}) {
  return <Form submit={submit} busy={busy} disabled={stepUpDisabled} action="Update Password" back={back}><>
                <p className="identity">{user?.email}</p>
                <label>Current password<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></label>
                <label>New password<Input required type="password" autoComplete="new-password" minLength={15} maxLength={256} value={password} onChange={e => setPassword(e.target.value)} /><small>At least 15 characters, maximum 256 bytes.</small></label>
                <label>Confirm new password<Input required type="password" autoComplete="new-password" minLength={15} maxLength={256} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></label>
                <label className="stay-signed-in"><Input type="checkbox" checked={signOutOthers} onChange={e => setSignOutOthers(e.target.checked)} />Sign out from all other sessions</label>
                <small>Your current session will always end. Other sessions remain active only if you uncheck this option.</small>
                <Button type="button" variant="link" disabled={busy} onClick={() => { navigate('forgot'); setEmail(user?.email || ''); }}>Forgot current password?</Button>
              </>{stepUp}</Form>;
}
