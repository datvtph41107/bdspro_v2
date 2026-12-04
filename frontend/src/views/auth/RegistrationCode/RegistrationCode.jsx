import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePublic } from '~/config/routes.config.js';
import React from 'react';
import { useAuth } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useOperation } from '~/app/context.js';
import { useAuthentication } from '~/app/authentication/context.js';
import RegistrationCodeContent from './RegistrationCodeContent.jsx';

export default function RegistrationCode() {
  const heading = usePageCopy();
  const { navigate } = useNavigation();
  const { busy, perform } = useOperation();
  const { setEmail } = useAuth();
  const { registration, now, seconds } = useAuthentication();
  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <RegistrationCodeContent challenge={registration.challenge} now={now} code={registration.code} setCode={registration.setCode} busy={busy} seconds={seconds} submit={event=>{event.preventDefault();void perform(registration.submitCode)}} checkRegistration={registration.check} resend={registration.resend} startOver={()=>{setEmail(registration.challenge?.email || '');navigate(routePublic.signUp.id)}}/>
    </>
  );
}
