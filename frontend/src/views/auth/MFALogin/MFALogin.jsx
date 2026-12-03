import React from 'react';
import { useNavigation, useFeedback, useAuth, useClock } from '~/app/context.js';
import MFALoginContent from './MFALoginContent.jsx';

export default function MFALogin() {
  const { navigate } = useNavigation();
  const { busy, setFailure } = useFeedback();
  const { verifyFactor, mfaLogin } = useAuth();
  const { now } = useClock();
  return (
    <MFALoginContent verifyFactor={verifyFactor} clearFailure={()=>setFailure('')} busy={busy} mfaLogin={mfaLogin} now={now} navigate={navigate}/>
  );
}
