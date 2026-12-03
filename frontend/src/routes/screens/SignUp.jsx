import React from 'react';
import { useNavigation, useFeedback, useAuth } from '../../app/context.js';
import SignUp from '../../views/auth/SignUp/index.js';

export default function SignUpRoute() {
  const { navigate } = useNavigation();
  const { busy, perform, serverErrors, clearFieldError } = useFeedback();
  const { email, setEmail, staySignedIn, setStaySignedIn, register, startGoogle } = useAuth();
  return (
    <SignUp busy={busy} serverErrors={serverErrors} email={email} onEmailChange={e=>setEmail(e.target.value)}
              clearFieldError={clearFieldError}
              staySignedIn={staySignedIn} onStaySignedInChange={e=>setStaySignedIn(e.target.checked)} register={register} signIn={()=>navigate('login')} google={()=>perform(()=>startGoogle('login'))}/>
  );
}
