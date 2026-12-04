import { routePublic } from '~/config/routes.config.js';
import React from 'react';
import { Outlet } from 'react-router-dom';
import { providerForPage } from '~/app/authentication/providers.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import { useVerification } from '~/app/authentication/verification.js';
import RuntimeBoundary from '~/components/ui/RuntimeBoundary/index.js';
import AuthLayoutContent from './AuthLayoutContent.jsx';
import PageFrame, { PageFeedback } from '~/layouts/PageFrame/index.js';
import { useSession, useSessionCandidates, useFeedback } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';

export default function AuthLayout() {
  const signInText = useResources('auth', 'SignIn');
  const { viewPage: page, displayPage, revision, navigate } = useNavigation();
  const { selectionKey } = useSession();
  const { verifiedCandidates } = useSessionCandidates();
  const { openAccountChooser } = useSessionActions();
  const { busy } = useOperation();
  const { expired } = useFeedback();
  const links = page === routePublic.signIn.id ? <>
    <Button variant="link" disabled={busy} onClick={() => navigate(routePublic.signUp.id)}>{signInText.create_account}</Button>
    {verifiedCandidates.length > 0 && <Button variant="link" disabled={busy} onClick={openAccountChooser}>{signInText.backToAccounts}</Button>}
  </> : null;
  const verification = useVerification();
  const Provider = providerForPage(page)?.Component;
  const content = <PageFrame after={links} page={displayPage} signedInWorkspace={false}>
    <RuntimeBoundary key={JSON.stringify([page, selectionKey, revision])} beforeFallback={<PageFeedback/>}><Outlet/></RuntimeBoundary>
  </PageFrame>;
  return <AuthLayoutContent page={displayPage} blocked={Boolean(expired)}>
    {Provider ? <Provider startup={verification.readStartup()}>{content}</Provider> : content}
  </AuthLayoutContent>;
}
