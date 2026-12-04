import { routePrivate } from '../../config/routes.config.js';
import React from 'react';
import { useAuth, useNavigation, useFlowControl, useSession, useSessionActions, useFeedback, useOperation } from '../context.js';
import { GoogleFlowContext } from './context.js';
import { useFlowLifecycle } from './lifecycle.js';
import { useGoogleConnection } from '../../hooks/useGoogleConnection.js';

export default function GoogleAccountProvider({ children, startup }) {
  const auth = useAuth();
  const { pageRef, revisionRef } = useNavigation();
  const { transition } = useFlowControl();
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
    onLinkFinished: () => transition(routePrivate.account.id), onFailure: setFailure,
  });
  useFlowLifecycle(google.clear);
  const value = {
    startGoogle: google.start,
    changeGoogleConnection: google.change,
  };

  return <GoogleFlowContext.Provider value={value}>{children}</GoogleFlowContext.Provider>;
}
