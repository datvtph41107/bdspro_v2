import React from 'react';
import { Button, Input, Form } from '../../components/ui/index.jsx';

export default function DeleteAccount({user,currentPassword,setCurrentPassword,deleteEmail,setDeleteEmail,deleteConfirmed,setDeleteConfirmed,busy,submit,back,navigate,setEmail,stepUp,stepUpDisabled}) {
  return <Form submit={submit} busy={busy} disabled={stepUpDisabled || !user?.hasPassword || !deleteConfirmed || deleteEmail.trim().toLowerCase()!==user.email} action="Permanently delete account" variant="danger" back={back}><>
                <p>Account: {user?.email}. This permanently deletes your profile, personal workspaces and sign-in credentials. Team data is not deleted automatically.</p>
                {!user?.hasPassword ? <><p>Set a BDSPro password before deleting your account.</p><Button type="button" variant="secondary" onClick={()=>{navigate('forgot');setEmail(user?.email||'')}}>Set password</Button></> : <>
                  <label>Current password<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></label>
                  <label>Type your email to confirm<Input required type="email" value={deleteEmail} onChange={e=>setDeleteEmail(e.target.value)}/></label>
                  <label><Input type="checkbox" checked={deleteConfirmed} onChange={e=>setDeleteConfirmed(e.target.checked)}/> I understand this cannot be undone</label>
                  <Button type="button" variant="secondary" disabled={busy} onClick={()=>navigate('workspaces')}>Review teams and workspaces</Button>
                </>}
              </>{stepUp}</Form>;
}
