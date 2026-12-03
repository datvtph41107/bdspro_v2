import React from 'react';
import { Outlet } from 'react-router-dom';
import FlowBoundary from './FlowBoundary.jsx';
import { useResources } from '../core/i18n/index.js';
import { Button } from '../components/ui/Button/index.js';
import RuntimeBoundary from '../components/ui/RuntimeBoundary/RuntimeBoundary.jsx';
import AuthLayout from '../layouts/AuthLayout/index.js';
import PageFrame from '../layouts/PageFrame/index.js';
import { useNavigation, useSession, useFeedback } from '../app/context.js';

export default function AuthShell() {
  const resources = useResources();
  const { viewPage: page, displayPage, navigate } = useNavigation();
  const { selectionKey, selection, verifiedCandidates, openAccountChooser } = useSession();
  const { notice, failure, connection, expired, busy } = useFeedback();
  const links = page === 'login' ? <>
    <Button variant="link" disabled={busy} onClick={() => navigate('register')}>{resources.auth.SignIn.create_account}</Button>
    {verifiedCandidates.length > 0 && <Button variant="link" disabled={busy} onClick={openAccountChooser}>{resources.auth.SignIn.backToAccounts}</Button>}
  </> : null;
  return <AuthLayout page={displayPage} blocked={Boolean(expired)}>
    <FlowBoundary><PageFrame after={links} page={displayPage} signedInWorkspace={false} notice={notice}
      failure={failure} connection={connection} selection={selection}>
      <RuntimeBoundary key={JSON.stringify([page, selectionKey])}><Outlet/></RuntimeBoundary>
    </PageFrame></FlowBoundary>
  </AuthLayout>;
}
