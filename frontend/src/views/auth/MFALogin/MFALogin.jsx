import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { useNavigation, useFeedback, useOperation } from '~/app/context.js';
import { useAuthentication } from '~/app/authentication/context.js';
import MFALoginContent from './MFALoginContent.jsx';

export default function MFALogin() {
  const heading = usePageCopy();
  const { navigate } = useNavigation();
  const { busy } = useOperation();
  const { setFailure } = useFeedback();
  const { verifyFactor, mfaLogin, now } = useAuthentication();
  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <MFALoginContent verifyFactor={verifyFactor} clearFailure={()=>setFailure('')} busy={busy} mfaLogin={mfaLogin} now={now} navigate={navigate}/>
    </>
  );
}
