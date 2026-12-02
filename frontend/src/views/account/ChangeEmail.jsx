import React from 'react';
import { Button, Input, Form } from '../../components/ui/index.jsx';

export default function ChangeEmail({page,user,newEmail,setNewEmail,currentPassword,setCurrentPassword,emailChangeAuthorization,emailChangeLink,available,busy,submit,back,stepUp,stepUpDisabled}) {
  return <Form submit={submit} busy={busy} disabled={stepUpDisabled || (page==='change-email-verify' && (!emailChangeLink?.token || !available.some(item=>item.id===emailChangeLink.id))) || (page==='change-email-authorize' && (!emailChangeAuthorization?.token || !available.some(item=>item.id===emailChangeAuthorization.id)))}
    action={page==='change-email-mailbox'?'Send security link':page==='change-email-verify'?'Confirm and update email':'Send verification link'} back={back}>
    {page==='change-email-mailbox' && <><p>Current email: <strong>{user?.email}</strong></p><small>This confirms access to your current mailbox, not a fresh Google password check.</small></>}
    {page==='change-email-authorize' && <>
                <p>Account: <strong>{available.find(item => item.id === emailChangeAuthorization?.id)?.user.email || 'Issuing session unavailable'}</strong></p>
                <label>New email<Input required type="email" autoComplete="email" maxLength={254} value={newEmail} onChange={e => setNewEmail(e.target.value)} /></label>
              </>}
    {page==='change-email' && <>
                <p className="identity">Current email: {user?.email}</p>
                <label>New email<Input required type="email" autoComplete="email" maxLength={254} value={newEmail} onChange={e => setNewEmail(e.target.value)} /></label>
                <label>Current password<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></label>
                <small>Your linked Google identity stays attached to your BDSPro account.</small>
              </>}
    {page==='change-email-verify' && <>
                <p>Account: <strong>{available.find(item => item.id === emailChangeLink?.id)?.user.email || 'Issuing session unavailable'}</strong></p>
                <p>New email: <strong>{emailChangeLink?.email || 'Link unavailable'}</strong></p>
                <small>Use the latest link in the same browser. If the session ended or the link expired, sign in and request a new link in Account Settings.</small>
              </>}
    {stepUp}
  </Form>;
}
