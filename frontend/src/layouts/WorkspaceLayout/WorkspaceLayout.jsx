import React, { useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';
import FlowBoundary from '~/routes/FlowBoundary.jsx';
import RuntimeBoundary from '~/components/ui/RuntimeBoundary/index.js';
import WorkspaceLayoutContent from './WorkspaceLayoutContent.jsx';
import PageFrame from '~/layouts/PageFrame/index.js';
import { useNavigation, useSession, useSessionActions, useFeedback, useOperation } from '~/app/context.js';
import { WorkspaceContext } from './context.js';

function SelectedWorkspace({ headings }) {
  const { page, teamId, revision, navigate } = useNavigation();
  const { selectionKey, selection, user } = useSession();
  const { logout, openAccountChooser, addAccount } = useSessionActions();
  const { busy } = useOperation();
  const { notice, failure, connection, expired } = useFeedback();
  const [currentTeam,setCurrentTeam] = useState(null);
  const [routeTeam,setRouteTeam] = useState(null);
  const workspace = useMemo(() => ({ currentTeam, setCurrentTeam, routeTeam, setRouteTeam }), [currentTeam, routeTeam]);
  return <WorkspaceContext.Provider value={workspace}>
    <WorkspaceLayoutContent page={page} teamId={teamId} routeTeam={routeTeam?.id === teamId ? routeTeam : null}
      currentTeam={currentTeam} user={user} busy={busy} blocked={Boolean(expired)} navigate={navigate}
      logout={logout} switchAccount={openAccountChooser} addAccount={addAccount}>
      <FlowBoundary><PageFrame Heading={headings[page]} page={page} signedInWorkspace notice={notice} failure={failure}
        connection={connection} selection={selection}>
        <RuntimeBoundary key={JSON.stringify([page, teamId, selectionKey, revision])}><Outlet/></RuntimeBoundary>
      </PageFrame></FlowBoundary>
    </WorkspaceLayoutContent>
  </WorkspaceContext.Provider>;
}

export default function WorkspaceLayout({ headings }) {
  const { selectionKey } = useSession();
  return <SelectedWorkspace key={selectionKey} headings={headings}/>;
}
