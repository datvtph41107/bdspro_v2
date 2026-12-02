import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button, Input, Form } from '../../../components/ui/index.jsx';

export default function GoogleConnection({page,user,selection,currentPassword,setCurrentPassword,password,setPassword,busy,session,submit,back,stepUp,stepUpDisabled}) {
  const copy=useResources().security.GoogleConnection;
  return <Form submit={submit} busy={busy} disabled={stepUpDisabled || (page==='google-link' && !session)} action={page==='google-link'?copy.xac_nhan_lien_ket:copy.disconnect_google_and_sign_out} back={back}>
    {page==='unlink-google' ? <>
                <p className="identity">{user?.email || selection?.user.email}</p>
                <label>{copy.current_password}<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></label>
                <small>{copy.this_disconnects_google_from_this}</small>
              </> : <label>{copy.mat_khau_hien_tai}<Input required type="password" maxLength={256} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>}
    {stepUp}
  </Form>;
}
