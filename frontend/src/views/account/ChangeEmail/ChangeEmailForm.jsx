import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { routePrivate, routePublic } from '~/config/routes.config.ts';
import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { useSession, useSessionCandidates, useAccount, useAppSelector } from '~/redux/hooks.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { changeEmailRules, mailboxEmailRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { InputField } from '../../../components/ui/Input/index.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';

export default function ChangeEmailForm({
  emailChangeAuthorization, emailChangeLink, changeEmail,
  stepUp = null, stepUpDisabled = false, serverErrors, clearFieldError,
}) {
  const page = useAppSelector(state => state.navigation.page);
  const { backToAccount } = useNavigationActions();
  const { user } = useSession();
  const { available } = useSessionCandidates();
  const { newEmail: initialEmail } = useAccount();
  const busy = useAppSelector(selectBusy);
  const copy=useResources($ => $.account.ChangeEmail);
  const common = useResources($ => $.common);
  const [newEmail,setNewEmail]=useState(initialEmail || '');
  const [currentPassword,setCurrentPassword]=useState('');
  const currentEmail = user?.email || available.find(item => item.id === emailChangeAuthorization?.id)?.user.email || '';
  const rules = page === routePrivate.changeEmail.id ? changeEmailRules : page === routePublic.emailChangeAuthorize.id ? mailboxEmailRules : {};
  const form = useFormValidation({ newEmail, currentPassword, currentEmail }, rules, serverErrors, clearFieldError);


  const disabled = stepUpDisabled ||
    (page === routePublic.emailChangeVerify.id && (!emailChangeLink?.available || !available.some(item => item.id === emailChangeLink.id))) ||
    (page === routePublic.emailChangeAuthorize.id && (!emailChangeAuthorization?.available || !available.some(item => item.id === emailChangeAuthorization.id)));
  async function submit(event){
    event.preventDefault();
    if(busy||disabled||!form.validate(event.currentTarget))return;
    try{await changeEmail({newEmail,currentPassword})}
    finally{setCurrentPassword('');form.reset()}
  }
  return <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    {page===routePrivate.changeEmailMailbox.id && <><p>{copy.current_email}<strong>{user?.email}</strong></p><small>{copy.this_confirms_access_to_your}</small></>}
    {page===routePublic.emailChangeAuthorize.id && <>
                <p>{copy.account}<strong>{available.find(item => item.id === emailChangeAuthorization?.id)?.user.email || copy.issuingSessionUnavailable}</strong></p>
                <InputField label={copy.new_email} required type="email" autoComplete="email" disabled={busy} {...form.field('newEmail', e=>setNewEmail(e.target.value))}/>
              </>}
    {page===routePrivate.changeEmail.id && <>
                <p className="identity">{copy.current_email}{user?.email}</p>
                <InputField label={copy.new_email} required type="email" autoComplete="email" disabled={busy} {...form.field('newEmail', e=>setNewEmail(e.target.value))}/>
                <InputField label={common.currentPassword} required type="password" autoComplete="current-password" disabled={busy} {...form.field('currentPassword', e=>setCurrentPassword(e.target.value))}/>
                <small>{copy.your_linked_google_identity_stays}</small>
              </>}
    {page===routePublic.emailChangeVerify.id && <>
                <p>{copy.account}<strong>{available.find(item => item.id === emailChangeLink?.id)?.user.email || copy.issuingSessionUnavailable}</strong></p>
                <p>{copy.new_email_2}<strong>{emailChangeLink?.email || copy.linkUnavailable}</strong></p>
                <small>{copy.use_the_latest_link_in}</small>
              </>}
    {stepUp}
    <FormActions submitLabel={page===routePrivate.changeEmailMailbox.id?copy.send_security_link:page===routePublic.emailChangeVerify.id?copy.confirm_and_update_email:copy.send_verification_link} busy={busy} disabled={disabled} onBack={backToAccount}/>
  </Form>;
}
