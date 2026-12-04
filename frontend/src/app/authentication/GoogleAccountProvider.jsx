import { routePrivate } from '../../config/routes.config.js';
import React from 'react';
import { useAuth, useSession, useFeedback } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { GoogleAccountContext } from './context.js';
import { useVerificationCleanup } from './verification.js';
import { useGoogleConnection } from '../../hooks/useGoogleConnection.js';

export default function GoogleAccountProvider({ children, startup }) {
  const auth = useAuth();
  const { pageRef, revisionRef, commitRoute } = useNavigation();
  const { selectedRef } = useSession();
  const { signInMethodChanged } = useSessionActions();
  const { staySignedIn } = auth;
  const { perform } = useOperation();
  const { setFailure } = useFeedback();
  const google = useGoogleConnection({
    initialCallback: startup.initialCallback?.intent === 'link' ? startup.initialCallback : null,
    pageRef, revisionRef, selectedRef, staySignedIn, perform,
    onPrimaryLogin: () => { throw new Error('invalid_google_link_session'); },
    onConnectionChanged: signInMethodChanged,
    onLinkFinished: () => commitRoute(routePrivate.account.id), onFailure: setFailure,
  });
  useVerificationCleanup(google.clear);
  const value = {
    startGoogle: google.start,
    changeGoogleConnection: google.change,
  };

  return <GoogleAccountContext.Provider value={value}>{children}</GoogleAccountContext.Provider>;
}
