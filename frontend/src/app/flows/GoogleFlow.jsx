import React from 'react';
import { AuthContext, AccountContext, useAuth, useAccount, useNavigation, useSession, useFeedback } from '../context.js';
import { useFlowLifecycle } from './lifecycle.js';
import { useGoogleConnection } from '../../hooks/useGoogleConnection.js';

export default function GoogleFlow({ children, startup }) {
  const auth = useAuth();
  const account = useAccount();
  const { pageRef, revisionRef, setPage } = useNavigation();
  const sessionState = useSession();
  const { selectedRef } = sessionState;
  const { staySignedIn } = auth;
  const { perform, setFailure } = useFeedback();
  const google = useGoogleConnection({
    initialCallback: startup.initialCallback?.intent === 'link' ? startup.initialCallback : null,
    pageRef, revisionRef, selectedRef, staySignedIn, perform,
    onPrimaryLogin: () => { throw new Error('invalid_google_link_session'); },
    onConnectionChanged: sessionState.signInMethodChanged,
    onLinkFinished: () => setPage('account'), onFailure: setFailure,
  });
  useFlowLifecycle(google.clear);
  return <AuthContext.Provider value={{ ...auth, startGoogle: google.start }}>
    <AccountContext.Provider value={{ ...account, changeGoogleConnection: google.change }}>{children}</AccountContext.Provider>
  </AuthContext.Provider>;
}
