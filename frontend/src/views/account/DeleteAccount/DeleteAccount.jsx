import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button, Input, Form } from '../../../components/ui/index.jsx';

export default function DeleteAccount({user,currentPassword,setCurrentPassword,deleteEmail,setDeleteEmail,deleteConfirmed,setDeleteConfirmed,busy,submit,back,navigate,setEmail,stepUp,stepUpDisabled}) {
  const copy=useResources().account.DeleteAccount;
  return <Form submit={submit} busy={busy} disabled={stepUpDisabled || !user?.hasPassword || !deleteConfirmed || deleteEmail.trim().toLowerCase()!==user.email} action={copy.permanently_delete_account} variant="danger" back={back}><>
                <p>{copy.account}{user?.email}{copy.this_permanently_deletes_your_profile}</p>
                {!user?.hasPassword ? <><p>{copy.set_a_bdspro_password_before}</p><Button type="button" variant="secondary" onClick={()=>{navigate('forgot');setEmail(user?.email||'')}}>{copy.set_password}</Button></> : <>
                  <label>{copy.current_password}<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></label>
                  <label>{copy.type_your_email_to_confirm}<Input required type="email" value={deleteEmail} onChange={e=>setDeleteEmail(e.target.value)}/></label>
                  <label><Input type="checkbox" checked={deleteConfirmed} onChange={e=>setDeleteConfirmed(e.target.checked)}/>{copy.i_understand_this_cannot_be}</label>
                  <Button type="button" variant="secondary" disabled={busy} onClick={()=>navigate('workspaces')}>{copy.review_teams_and_workspaces}</Button>
                </>}
              </>{stepUp}</Form>;
}
