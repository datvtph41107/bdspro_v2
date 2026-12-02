import React from 'react';
import { Button, Input, Form } from '../../components/ui/index.jsx';

export default function GoogleConnection({page,user,selection,currentPassword,setCurrentPassword,password,setPassword,busy,session,submit,back,stepUp,stepUpDisabled}) {
  return <Form submit={submit} busy={busy} disabled={stepUpDisabled || (page==='google-link' && !session)} action={page==='google-link'?'Xác nhận liên kết':'Disconnect Google and sign out'} back={back}>
    {page==='unlink-google' ? <>
                <p className="identity">{user?.email || selection?.user.email}</p>
                <label>Current password<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></label>
                <small>This disconnects Google from this BDSPro account, not from your Google Account. Reconnecting requires verified matching email and current BDSPro password.</small>
              </> : <label>Mật khẩu hiện tại<Input required type="password" maxLength={256} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>}
    {stepUp}
  </Form>;
}
