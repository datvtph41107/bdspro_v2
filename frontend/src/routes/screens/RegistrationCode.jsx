import React from 'react';
import { useNavigation, useFeedback, useAuth, useClock } from '../../app/context.js';
import RegistrationCode from '../../views/auth/RegistrationCode/index.js';

export default function RegistrationCodeRoute() {
  const { navigate } = useNavigation();
  const { busy, perform } = useFeedback();
  const { email, setEmail, register, registration } = useAuth();
  const { now, seconds } = useClock();
  return (
    <RegistrationCode challenge={registration.challenge} now={now} code={registration.code} setCode={registration.setCode} busy={busy} seconds={seconds} submit={event=>{event.preventDefault();void perform(registration.submitCode)}} checkRegistration={registration.check} resend={registration.resend} startOver={()=>{setEmail(registration.challenge?.email || '');navigate('register')}}/>
  );
}
