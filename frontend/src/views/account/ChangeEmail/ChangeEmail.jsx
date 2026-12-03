import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { changeEmailRules, mailboxEmailRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { InputField } from '../../../components/ui/Input/index.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';

export default function ChangeEmail({page,user,initialEmail,emailChangeAuthorization,emailChangeLink,available,busy,changeEmail,back,stepUp,stepUpDisabled}) {
  const copy=useResources('account', 'ChangeEmail');
  const [newEmail,setNewEmail]=useState(initialEmail || '');
  const [currentPassword,setCurrentPassword]=useState('');
  const currentEmail = user?.email || available.find(item => item.id === emailChangeAuthorization?.id)?.user.email || '';
  const rules = page === 'change-email' ? changeEmailRules : page === 'change-email-authorize' ? mailboxEmailRules : {};
  const form = useFormValidation({ newEmail, currentPassword, currentEmail }, rules);
  const validation = useResources('auth', 'validation');
  const error = name => validation[form.issue(name)] || '';
  const disabled = stepUpDisabled ||
    (page === 'change-email-verify' && (!emailChangeLink?.token || !available.some(item => item.id === emailChangeLink.id))) ||
    (page === 'change-email-authorize' && (!emailChangeAuthorization?.token || !available.some(item => item.id === emailChangeAuthorization.id)));
  async function submit(event){
    event.preventDefault();
    if(busy||disabled||!form.validate())return;
    try{await changeEmail({newEmail,currentPassword})}
    finally{setCurrentPassword('')}
  }
  return <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    {page==='change-email-mailbox' && <><p>{copy.current_email}<strong>{user?.email}</strong></p><small>{copy.this_confirms_access_to_your}</small></>}
    {page==='change-email-authorize' && <>
                <p>{copy.account}<strong>{available.find(item => item.id === emailChangeAuthorization?.id)?.user.email || copy.issuingSessionUnavailable}</strong></p>
                <InputField label={copy.new_email} name="newEmail" required type="email" autoComplete="email" value={newEmail} disabled={busy} error={error('newEmail')} onBlur={()=>form.touch('newEmail')} onChange={e=>setNewEmail(e.target.value)}/>
              </>}
    {page==='change-email' && <>
                <p className="identity">{copy.current_email}{user?.email}</p>
                <InputField label={copy.new_email} name="newEmail" required type="email" autoComplete="email" value={newEmail} disabled={busy} error={error('newEmail')} onBlur={()=>form.touch('newEmail')} onChange={e=>setNewEmail(e.target.value)}/>
                <InputField label={copy.current_password} name="currentPassword" required type="password" autoComplete="current-password" value={currentPassword} disabled={busy} error={error('currentPassword')} onBlur={()=>form.touch('currentPassword')} onChange={e=>setCurrentPassword(e.target.value)}/>
                <small>{copy.your_linked_google_identity_stays}</small>
              </>}
    {page==='change-email-verify' && <>
                <p>{copy.account}<strong>{available.find(item => item.id === emailChangeLink?.id)?.user.email || copy.issuingSessionUnavailable}</strong></p>
                <p>{copy.new_email_2}<strong>{emailChangeLink?.email || copy.linkUnavailable}</strong></p>
                <small>{copy.use_the_latest_link_in}</small>
              </>}
    {stepUp}
    <FormActions submitLabel={page==='change-email-mailbox'?copy.send_security_link:page==='change-email-verify'?copy.confirm_and_update_email:copy.send_verification_link} busy={busy} disabled={disabled} onBack={back}/>
  </Form>;
}
