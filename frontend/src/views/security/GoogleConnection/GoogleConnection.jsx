import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React, { useState } from 'react';
import { useSensitiveAction } from '~/views/security/components/StepUpFields';
import { useSession } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useOperation } from '~/app/context.js';
import { useGoogleAccount } from '~/app/authentication/context.js';
import { routePrivate } from '~/config/routes.config.js';
import { useResources } from '../../../core/i18n/index.js';
import { currentPasswordRules } from '../../../core/validation/identity.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';
import { InputField } from '../../../components/ui/Input/index.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';


export default function GoogleConnection() {
  const heading = usePageCopy();
  const { page, backToAccount } = useNavigation();
  const { selection, user, session } = useSession();
  const { busy } = useOperation();
  const { changeGoogleConnection } = useGoogleAccount();
  const stepUp = useSensitiveAction();
  const copy=useResources($ => $.security.GoogleConnection);
  const common = useResources($ => $.common);
  const [password,setPassword]=useState('');
  const unlink=page===routePrivate.googleUnlink.id;
  const form = useFormValidation({ password }, currentPasswordRules);
  const disabled=stepUp.disabled || !session;
  async function submit(event){
    event.preventDefault();
    if(busy||disabled||!form.validate())return;
    try{await changeGoogleConnection(password, stepUp.proof)}
    finally{setPassword('')}
  }
  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    {unlink&&<p className="identity">{user?.email || selection?.user.email}</p>}
    <InputField label={common.currentPassword} name="password" required type="password" autoComplete="current-password" value={password} disabled={busy} {...form.field('password', e => setPassword(e.target.value))}/>
    {unlink&&<small>{copy.this_disconnects_google_from_this}</small>}
    {stepUp.fields}
    <FormActions submitLabel={unlink?copy.disconnect_google_and_sign_out:copy.xac_nhan_lien_ket} busy={busy} disabled={disabled} onBack={backToAccount}/>
  </Form>
  </>;
}
