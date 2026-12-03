import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { currentPasswordRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { InputField } from '../../../components/ui/Input/index.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';

export default function GoogleConnection({page,user,selection,busy,session,changeConnection,back,stepUp,stepUpDisabled}) {
  const copy=useResources('security', 'GoogleConnection');
  const [password,setPassword]=useState('');
  const unlink=page==='unlink-google';
  const form = useFormValidation({ password }, currentPasswordRules);
  const validation = useResources('auth', 'validation');
  const disabled=stepUpDisabled || !session;
  async function submit(event){
    event.preventDefault();
    if(busy||disabled||!form.validate())return;
    try{await changeConnection(password)}
    finally{setPassword('')}
  }
  return <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    {unlink&&<p className="identity">{user?.email || selection?.user.email}</p>}
    <InputField label={unlink?copy.current_password:copy.mat_khau_hien_tai} name="password" required type="password" autoComplete="current-password" value={password} disabled={busy} error={validation[form.issue('password')] || ''} onBlur={()=>form.touch('password')} onChange={e=>setPassword(e.target.value)}/>
    {unlink&&<small>{copy.this_disconnects_google_from_this}</small>}
    {stepUp}
    <FormActions submitLabel={unlink?copy.disconnect_google_and_sign_out:copy.xac_nhan_lien_ket} busy={busy} disabled={disabled} onBack={back}/>
  </Form>;
}
