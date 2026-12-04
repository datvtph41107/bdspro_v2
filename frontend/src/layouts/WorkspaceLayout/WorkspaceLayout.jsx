import React, { useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { providerForPage } from '~/app/authentication/providers.js';
import { useVerification } from '~/app/authentication/verification.js';
import RuntimeBoundary from '~/components/ui/RuntimeBoundary/index.js';
import WorkspaceLayoutContent from './WorkspaceLayoutContent.jsx';
import PageFrame, { PageFeedback } from '~/layouts/PageFrame/index.js';
import { useSession, useFeedback } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { WorkspaceContext } from './context.js';

function SelectedWorkspace() {
  const { page, viewPage, teamId, revision, navigate } = useNavigation();
  const { selectionKey, user } = useSession();
  const { logout, openAccountChooser, addAccount } = useSessionActions();
  const { busy } = useOperation();
  const { expired } = useFeedback();
  const [currentTeam,setCurrentTeam] = useState(null);
  const [routeTeam,setRouteTeam] = useState(null);
  const workspace = useMemo(() => ({ currentTeam, setCurrentTeam, routeTeam, setRouteTeam }), [currentTeam, routeTeam]);
  const verification = useVerification();
  const Provider = providerForPage(viewPage)?.Component;
  const content = <PageFrame page={page} signedInWorkspace>
    <RuntimeBoundary key={JSON.stringify([page, teamId, selectionKey, revision])} beforeFallback={<PageFeedback/>}><Outlet/></RuntimeBoundary>
  </PageFrame>;
  return <WorkspaceContext.Provider value={workspace}>
    <WorkspaceLayoutContent page={page} teamId={teamId} routeTeam={routeTeam?.id === teamId ? routeTeam : null}
      currentTeam={currentTeam} user={user} busy={busy} blocked={Boolean(expired)} navigate={navigate}
      logout={logout} switchAccount={openAccountChooser} addAccount={addAccount}>
      {Provider ? <Provider startup={verification.readStartup()}>{content}</Provider> : content}
    </WorkspaceLayoutContent>
  </WorkspaceContext.Provider>;
}

export default function WorkspaceLayout() {
  const { selectionKey } = useSession();
  return <SelectedWorkspace key={selectionKey}/>;
}
