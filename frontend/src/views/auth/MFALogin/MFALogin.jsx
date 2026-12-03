import React from 'react';
import { useNavigation, useFeedback, useOperation } from '~/app/context.js';
import { useLoginFlow } from '~/app/flows/context.js';
import MFALoginContent from './MFALoginContent.jsx';

export default function MFALogin() {
  const { navigate } = useNavigation();
  const { busy } = useOperation();
  const { setFailure } = useFeedback();
  const { verifyFactor, mfaLogin, now } = useLoginFlow();
  return (
    <MFALoginContent verifyFactor={verifyFactor} clearFailure={()=>setFailure('')} busy={busy} mfaLogin={mfaLogin} now={now} navigate={navigate}/>
  );
}
