import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Input } from '../../../components/ui/Input/index.js';
import { Form } from '../../../components/ui/Form/index.js';

export default function GoogleConnection({page,user,selection,busy,session,changeConnection,back,stepUp,stepUpDisabled}) {
  const copy=useResources('security', 'GoogleConnection');
  const [password,setPassword]=useState('');
  const unlink=page==='unlink-google';
  const disabled=stepUpDisabled || !session || !password;
  async function submit(event){
    event.preventDefault();
    if(busy||disabled)return;
    try{await changeConnection(password)}
    finally{setPassword('')}
  }
  return <Form submit={submit} busy={busy} disabled={disabled} action={unlink?copy.disconnect_google_and_sign_out:copy.xac_nhan_lien_ket} back={back}>
    {unlink&&<p className="identity">{user?.email || selection?.user.email}</p>}
    <label>{unlink?copy.current_password:copy.mat_khau_hien_tai}<Input required type="password" maxLength={256} autoComplete="current-password" value={password} disabled={busy} onChange={e=>setPassword(e.target.value)} /></label>
    {unlink&&<small>{copy.this_disconnects_google_from_this}</small>}
    {stepUp}
  </Form>;
}
