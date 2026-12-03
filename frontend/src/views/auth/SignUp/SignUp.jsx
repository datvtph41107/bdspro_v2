import React from 'react';
import { useNavigation, useFeedback, useAuth } from '~/app/context.js';
import SignUpContent from './SignUpContent.jsx';

export default function SignUp() {
  const { navigate } = useNavigation();
  const { busy, perform, serverErrors, clearFieldError } = useFeedback();
  const { email, setEmail, staySignedIn, setStaySignedIn, register, startGoogle } = useAuth();
  return (
    <SignUpContent busy={busy} serverErrors={serverErrors} email={email} onEmailChange={e=>setEmail(e.target.value)}
              clearFieldError={clearFieldError}
              staySignedIn={staySignedIn} onStaySignedInChange={e=>setStaySignedIn(e.target.checked)} register={register} signIn={()=>navigate('login')} google={()=>perform(()=>startGoogle('login'))}/>
  );
}
