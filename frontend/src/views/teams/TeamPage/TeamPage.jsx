import React from 'react';
import { useSession, useAuth } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { useWorkspace } from '~/layouts/WorkspaceLayout/context.js';
import { useAccountScope } from '~/hooks/useAccountScope.js';
import { writeTeamSelection } from '~/core/session/team-selection.js';
import TeamRoutes from '~/views/teams/TeamRoutes';

// Bind the selected account and workspace label once for every team route.
export default function TeamPage({ children }) {
  const { page, teamId, revision, navigate } = useNavigation();
  const { selection, selectionKey } = useSession();
  const { addAccount } = useSessionActions();
  const { busy, perform } = useOperation();
  const { setEmail } = useAuth();
  const { currentTeam, setCurrentTeam, setRouteTeam } = useWorkspace();
  const scope = useAccountScope();
  const routeCurrent = scope.current;
  return <TeamRoutes key={JSON.stringify([selectionKey,page,teamId,revision])}
    page={page} teamId={teamId} sessionId={selection.id} busy={busy} perform={perform} navigate={navigate}
    currentTeam={currentTeam} isRouteCurrent={routeCurrent}
    setCurrentTeam={team=>{if(routeCurrent()){setCurrentTeam(team);writeTeamSelection(selection.id,team?.id)}}}
    setRouteTeam={team=>{if(routeCurrent())setRouteTeam(team)}}
    onInvalidSession={scope.onInvalidSession}
    signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}}>
    {children}
  </TeamRoutes>;
}
