import { routePublic } from '~/config/routes.config.js';
import React from 'react';
import { Outlet } from 'react-router-dom';
import FlowBoundary from '~/routes/FlowBoundary.jsx';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import RuntimeBoundary from '~/components/ui/RuntimeBoundary/index.js';
import AuthLayoutContent from './AuthLayoutContent.jsx';
import PageFrame from '~/layouts/PageFrame/index.js';
import { useNavigation, useSession, useSessionCandidates, useSessionActions, useFeedback, useOperation } from '~/app/context.js';

export default function AuthLayout({ headings }) {
  const signInText = useResources('auth', 'SignIn');
  const { viewPage: page, displayPage, revision, navigate } = useNavigation();
  const { selectionKey, selection } = useSession();
  const { verifiedCandidates } = useSessionCandidates();
  const { openAccountChooser } = useSessionActions();
  const { busy } = useOperation();
  const { notice, failure, connection, expired } = useFeedback();
  const links = page === routePublic.signIn.id ? <>
    <Button variant="link" disabled={busy} onClick={() => navigate(routePublic.signUp.id)}>{signInText.create_account}</Button>
    {verifiedCandidates.length > 0 && <Button variant="link" disabled={busy} onClick={openAccountChooser}>{signInText.backToAccounts}</Button>}
  </> : null;
  return <AuthLayoutContent page={displayPage} blocked={Boolean(expired)}>
    <FlowBoundary><PageFrame Heading={headings[displayPage]} after={links} page={displayPage} signedInWorkspace={false} notice={notice}
      failure={failure} connection={connection} selection={selection}>
      <RuntimeBoundary key={JSON.stringify([page, selectionKey, revision])}><Outlet/></RuntimeBoundary>
    </PageFrame></FlowBoundary>
  </AuthLayoutContent>;
}
