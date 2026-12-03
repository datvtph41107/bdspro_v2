import React from 'react';
import { AuthContext, AccountContext, useAuth, useAccount, useNavigation, useSession, useFeedback, useClock } from '../context.js';
import { useFlowLifecycle } from './lifecycle.js';
import { useGoogleConnection } from '../../hooks/useGoogleConnection.js';

export default function GoogleFlow({ children, startup }) {
  const auth = useAuth();
  const account = useAccount();
  const { page, pageRef, setPage, navigate } = useNavigation();
  const sessionState = useSession();
  const { selectedRef, user, choose, acceptSession } = sessionState;
  const { email, setEmail, staySignedIn } = auth;
  const { busy, perform, setNotice, setFailure } = useFeedback();
  const { now, seconds, cooldown } = useClock();
  const google = useGoogleConnection({
    initialCallback: startup.initialCallback?.intent === 'link' ? startup.initialCallback : null,
    pageRef, selectedRef, staySignedIn, perform,
    onPrimaryLogin: () => { throw new Error('invalid_google_link_session'); },
    onConnectionChanged: sessionState.signInMethodChanged,
    onLinkFinished: () => setPage('account'),
  });
  useFlowLifecycle(google.clear);
  return <AuthContext.Provider value={{ ...auth, startGoogle: google.start }}>
    <AccountContext.Provider value={{ ...account, changeGoogleConnection: google.change }}>{children}</AccountContext.Provider>
  </AuthContext.Provider>;
}
