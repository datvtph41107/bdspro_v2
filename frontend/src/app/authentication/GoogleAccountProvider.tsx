import { routePrivate } from '../../config/routes.config.ts';
import React from 'react';
import { useAppSelector, useSession, useFeedbackActions } from '~/redux/hooks.ts';
import { selectStaySignedIn } from '~/redux/slices/authentication.slice.ts';
import { useNavigation } from '~/routes/navigation.context.ts';
import { selectRestoreRevision } from '~/redux/slices/session.slice.ts';
import { useSessionActions, useOperation } from '~/app/context.js';
import { GoogleAccountContext } from './context.ts';
import type { AuthenticationProviderProps, GoogleAccountValue } from './context.ts';
import { useVerificationCleanup } from './verification.ts';
import { useGoogleConnection } from '../../hooks/useGoogleConnection.js';

export default function GoogleAccountProvider({ children, startup }: AuthenticationProviderProps) {
  const { pageRef, revision, revisionRef, commitRoute } = useNavigation();
  const { selectedRef } = useSession();
  const restoreRevision = useAppSelector(selectRestoreRevision);
  const { signInMethodChanged } = useSessionActions();
  const staySignedIn = useAppSelector(selectStaySignedIn);
  const { perform } = useOperation();
  const { setFailure } = useFeedbackActions();
  const google = useGoogleConnection({
    initialCallback: startup.initialCallback?.intent === 'link' ? startup.initialCallback : null,
    pageRef, routeRevision: revision, revisionRef, selectedRef, restoreRevision, staySignedIn, perform,
    onPrimaryLogin: () => { throw new Error('invalid_google_link_session'); },
    onConnectionChanged: signInMethodChanged,
    onLinkFinished: () => commitRoute(routePrivate.account.id), onFailure: setFailure,
  });
  useVerificationCleanup(google.clear);
  const value: GoogleAccountValue = {
    startGoogle: google.start,
    changeGoogleConnection: google.change,
  };

  return <GoogleAccountContext.Provider value={value}>{children}</GoogleAccountContext.Provider>;
}
