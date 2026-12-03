import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import FlowBoundary from '~/routes/FlowBoundary.jsx';
import RuntimeBoundary from '~/components/ui/RuntimeBoundary/index.js';
import WorkspaceLayoutContent from './WorkspaceLayoutContent.jsx';
import PageFrame from '~/layouts/PageFrame/index.js';
import { useNavigation, useSession, useFeedback } from '~/app/context.js';
import { WorkspaceContext } from '~/routes/workspace-context.js';

function SelectedWorkspace() {
  const { page, teamId, navigateWorkspace } = useNavigation();
  const { selectionKey, selection, user, logout, openAccountChooser, addAccount } = useSession();
  const { notice, failure, connection, expired, busy } = useFeedback();
  const [currentTeam,setCurrentTeam] = useState(null);
  const [routeTeam,setRouteTeam] = useState(null);
  return <WorkspaceContext.Provider value={{ currentTeam, setCurrentTeam, routeTeam, setRouteTeam }}>
    <WorkspaceLayoutContent page={page} teamId={teamId} routeTeam={routeTeam?.id === teamId ? routeTeam : null}
      currentTeam={currentTeam} user={user} busy={busy} blocked={Boolean(expired)} navigate={navigateWorkspace}
      logout={logout} switchAccount={openAccountChooser} addAccount={addAccount}>
      <FlowBoundary><PageFrame page={page} signedInWorkspace notice={notice} failure={failure}
        connection={connection} selection={selection}>
        <RuntimeBoundary key={JSON.stringify([page, teamId, selectionKey])}><Outlet/></RuntimeBoundary>
      </PageFrame></FlowBoundary>
    </WorkspaceLayoutContent>
  </WorkspaceContext.Provider>;
}

export default function WorkspaceLayout() {
  const { selectionKey } = useSession();
  return <SelectedWorkspace key={selectionKey}/>;
}
