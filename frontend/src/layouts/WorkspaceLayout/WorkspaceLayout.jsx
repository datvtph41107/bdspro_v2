import React, { useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { providerForPage } from '~/app/authentication/providers.js';
import { useVerification } from '~/app/authentication/verification.js';
import RuntimeBoundary from '~/components/ui/RuntimeBoundary/index.js';
import WorkspaceLayoutContent from './WorkspaceLayoutContent.jsx';
import PageFrame, { PageFeedback } from '~/layouts/PageFrame/index.js';
import { useSelector } from 'react-redux';
import { useSession } from '~/redux/hooks.js';
import { selectSelectedSession, selectExpired } from '~/redux/slices/session.slice.js';
import { selectBusy } from '~/redux/slices/operation.slice.js';
import { sessionKey } from '~/core/session/session-store.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions } from '~/app/context.js';
import { WorkspaceContext } from './context.js';

function SelectedWorkspace() {
  const { page, viewPage, teamId, revision, navigate } = useNavigation();
  const { selectionKey, user } = useSession();
  const { logout, openAccountChooser, addAccount } = useSessionActions();
  const busy = useSelector(selectBusy);
  const expired = useSelector(selectExpired);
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
  const selectionKey = useSelector(state => sessionKey(selectSelectedSession(state)));
  return <SelectedWorkspace key={selectionKey}/>;
}
