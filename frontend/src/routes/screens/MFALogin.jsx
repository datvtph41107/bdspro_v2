import React from 'react';
import { useNavigation, useFeedback, useAuth, useClock } from '../../app/context.js';
import MFALogin from '../../views/auth/MFALogin/index.js';

export default function MFALoginRoute() {
  const { navigate } = useNavigation();
  const { busy, setFailure } = useFeedback();
  const { verifyFactor, mfaLogin } = useAuth();
  const { now } = useClock();
  return (
    <MFALogin verifyFactor={verifyFactor} clearFailure={()=>setFailure('')} busy={busy} mfaLogin={mfaLogin} now={now} navigate={navigate}/>
  );
}
