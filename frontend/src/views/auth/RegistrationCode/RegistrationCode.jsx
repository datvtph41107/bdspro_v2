import React from 'react';
import { useNavigation, useFeedback, useAuth, useClock } from '~/app/context.js';
import RegistrationCodeContent from './RegistrationCodeContent.jsx';

export default function RegistrationCode() {
  const { navigate } = useNavigation();
  const { busy, perform } = useFeedback();
  const { setEmail, registration } = useAuth();
  const { now, seconds } = useClock();
  return (
    <RegistrationCodeContent challenge={registration.challenge} now={now} code={registration.code} setCode={registration.setCode} busy={busy} seconds={seconds} submit={event=>{event.preventDefault();void perform(registration.submitCode)}} checkRegistration={registration.check} resend={registration.resend} startOver={()=>{setEmail(registration.challenge?.email || '');navigate('register')}}/>
  );
}
