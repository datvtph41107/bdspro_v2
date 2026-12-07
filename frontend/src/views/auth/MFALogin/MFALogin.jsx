import { selectBusy } from '~/redux/slices/operation.slice.ts';
import React, { useEffect, useRef, useState } from 'react';
import { routePublic, routePrivate } from '~/config/routes.config.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback } from '~/layouts/PageFrame';
import { useFeedbackActions, useAppSelector } from '~/redux/hooks.ts';
import { useNavigation } from '~/routes/navigation.context.ts';
import { useAuthentication } from '~/app/authentication/context.ts';
import { Form } from '../../../components/ui/Form/index.js';
import { factorIssue } from '../../../core/security/mfaFactor.ts';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import FactorField, { FactorSwitch } from '../../../components/security/FactorField/index.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';

export default function MFALogin() {
  const content = useRef(null);
  useEffect(() => { content.current?.focus({ preventScroll: true }); }, []);
  const { page, navigate } = useNavigation();
  const busy = useAppSelector(selectBusy);
  const { setFailure } = useFeedbackActions();
  const { verifyFactor, mfaLogin, now } = useAuthentication();
  const copy=useResources($ => $.auth.MFALogin);
  const [factor,setFactor]=useState('totp');
  const [code,setCode]=useState('');

  const form=useFormValidation({code},{code:value=>factorIssue(factor,value)});
  const disabled=busy||!mfaLogin||now>=mfaLogin.deadline;
  async function submit(event){
    event.preventDefault();
    if(disabled||Date.now()>=mfaLogin.deadline||!form.validate(event.currentTarget))return;
    try{await verifyFactor({factor,code})}finally{setCode('')}
  }
  return <div ref={content} tabIndex={-1} data-mfa-stage="true">
    <PageHeading title={copy.title} subtitle={copy.subtitle} resourceKey="auth.MFALogin"/>
    <PageFeedback/>
    <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <FactorField factor={factor} disabled={busy} onChange={setCode} {...form.field('code')} name="mfaCode"/>
    <small>{factor==='totp'?copy.enter_the_six_digit_code:copy.use_one_of_the_recovery}</small>
    <Button type="submit" disabled={disabled} loading={busy}>{busy?copy.verifying:copy.verify_and_sign_in}</Button>
    <FactorSwitch factor={factor} disabled={busy} onChange={next=>{setFactor(next);setCode('');form.reset();setFailure('')}}/>
    <Button type="button" variant="link" disabled={busy} onClick={()=>navigate(page===routePrivate.switchAccount.id?routePublic.continueAccount.id:routePublic.signIn.id,{restart:true})}>{copy.cancel_and_sign_in_again}</Button>
    <small>{copy.refreshing_or_leaving_this_page}</small>
    </Form>
  </div>;
}
