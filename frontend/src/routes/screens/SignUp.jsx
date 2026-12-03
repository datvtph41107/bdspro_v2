import React from 'react';
import { useNavigation, useFeedback, useAuth } from '../../app/context.js';
import SignUp from '../../views/auth/SignUp/index.js';

export default function SignUpRoute() {
  const { navigate } = useNavigation();
  const { busy, perform } = useFeedback();
  const { email, setEmail, staySignedIn, setStaySignedIn, fieldError, setFieldError, register, startGoogle } = useAuth();
  return (
    <SignUp busy={busy} fieldError={fieldError} email={email} onEmailChange={e=>{setEmail(e.target.value);if(fieldError==='email_already_exists')setFieldError('')}}
              clearUsernameError={()=>{if(fieldError!=='email_already_exists')setFieldError('')}}
              staySignedIn={staySignedIn} onStaySignedInChange={e=>setStaySignedIn(e.target.checked)} register={register} signIn={()=>navigate('login')} google={()=>perform(()=>startGoogle('login'))}/>
  );
}
