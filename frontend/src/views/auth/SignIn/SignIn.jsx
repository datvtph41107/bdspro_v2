import React from 'react';
import { useNavigation, useFeedback, useAuth } from '~/app/context.js';
import SignInContent from './SignInContent.jsx';

export default function SignIn() {
  const { navigate } = useNavigation();
  const { busy, setFailure, perform } = useFeedback();
  const { email, setEmail, staySignedIn, setStaySignedIn, signInWithPassword, startGoogle } = useAuth();
  return (
    <SignInContent busy={busy} clearCredentialError={()=>setFailure(previous=>previous?.key==='errors.invalid_credentials'?'':previous)} email={email} onEmailChange={e=>setEmail(e.target.value)}
              staySignedIn={staySignedIn} onStaySignedInChange={e=>setStaySignedIn(e.target.checked)} signInWithPassword={signInWithPassword}
              forgot={()=>navigate('forgot')} google={()=>perform(()=>startGoogle('login'))}/>
  );
}
