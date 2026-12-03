import React from 'react';
import { useNavigation, useFeedback, useAuth } from '../../app/context.js';
import SignIn from '../../views/auth/SignIn/index.js';

export default function SignInRoute() {
  const { navigate } = useNavigation();
  const { busy, setFailure, perform } = useFeedback();
  const { email, setEmail, staySignedIn, setStaySignedIn, signInWithPassword, startGoogle } = useAuth();
  return (
    <SignIn busy={busy} clearCredentialError={()=>setFailure(previous=>previous?.key==='errors.invalid_credentials'?'':previous)} email={email} onEmailChange={e=>setEmail(e.target.value)}
              staySignedIn={staySignedIn} onStaySignedInChange={e=>setStaySignedIn(e.target.checked)} signInWithPassword={signInWithPassword}
              forgot={()=>navigate('forgot')} google={()=>perform(()=>startGoogle('login'))}/>
  );
}
