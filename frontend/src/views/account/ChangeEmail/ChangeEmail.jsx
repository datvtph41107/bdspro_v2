import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Input } from '../../../components/ui/Input/index.js';
import { Form } from '../../../components/ui/Form/index.js';

export default function ChangeEmail({page,user,initialEmail,emailChangeAuthorization,emailChangeLink,available,busy,changeEmail,back,stepUp,stepUpDisabled}) {
  const copy=useResources('account', 'ChangeEmail');
  const [newEmail,setNewEmail]=useState(initialEmail);
  const [currentPassword,setCurrentPassword]=useState('');
  const disabled=stepUpDisabled || (page==='change-email-verify' && (!emailChangeLink?.token || !available.some(item=>item.id===emailChangeLink.id))) || (page==='change-email-authorize' && (!newEmail.trim() || !emailChangeAuthorization?.token || !available.some(item=>item.id===emailChangeAuthorization.id))) || (page==='change-email' && (!newEmail.trim() || newEmail.trim().toLowerCase()===user?.email || !currentPassword));
  async function submit(event){
    event.preventDefault();
    if(busy||disabled)return;
    try{await changeEmail({newEmail,currentPassword})}
    finally{setCurrentPassword('')}
  }
  return <Form submit={submit} busy={busy} disabled={disabled}
    action={page==='change-email-mailbox'?copy.send_security_link:page==='change-email-verify'?copy.confirm_and_update_email:copy.send_verification_link} back={back}>
    {page==='change-email-mailbox' && <><p>{copy.current_email}<strong>{user?.email}</strong></p><small>{copy.this_confirms_access_to_your}</small></>}
    {page==='change-email-authorize' && <>
                <p>{copy.account}<strong>{available.find(item => item.id === emailChangeAuthorization?.id)?.user.email || copy.issuingSessionUnavailable}</strong></p>
                <label>{copy.new_email}<Input required type="email" autoComplete="email" maxLength={254} value={newEmail} disabled={busy} onChange={e => setNewEmail(e.target.value)} /></label>
              </>}
    {page==='change-email' && <>
                <p className="identity">{copy.current_email}{user?.email}</p>
                <label>{copy.new_email}<Input required type="email" autoComplete="email" maxLength={254} value={newEmail} disabled={busy} onChange={e => setNewEmail(e.target.value)} /></label>
                <label>{copy.current_password}<Input required type="password" autoComplete="current-password" maxLength={256} value={currentPassword} disabled={busy} onChange={e => setCurrentPassword(e.target.value)} /></label>
                <small>{copy.your_linked_google_identity_stays}</small>
              </>}
    {page==='change-email-verify' && <>
                <p>{copy.account}<strong>{available.find(item => item.id === emailChangeLink?.id)?.user.email || copy.issuingSessionUnavailable}</strong></p>
                <p>{copy.new_email_2}<strong>{emailChangeLink?.email || copy.linkUnavailable}</strong></p>
                <small>{copy.use_the_latest_link_in}</small>
              </>}
    {stepUp}
  </Form>;
}
