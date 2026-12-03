import React from 'react';
import { useNavigation, useSession, useFeedback, useAuth } from '~/app/context.js';
import { useWorkspace } from '~/layouts/WorkspaceLayout/context.js';
import { sameRecord } from '~/core/session/session-store.js';
import { writeTeamSelection } from '~/core/session/team-selection.js';
import TeamRoutes from '~/views/teams/TeamRoutes';

// Bind the selected account and workspace label once for every team route.
export default function TeamPage({ children }) {
  const { page, pageRef, teamId, teamIdRef, revision, revisionRef, navigateWorkspace } = useNavigation();
  const { selection, selectionKey, selectedRef, checkSelected, addAccount } = useSession();
  const { busy, perform } = useFeedback();
  const { setEmail } = useAuth();
  const { currentTeam, setCurrentTeam, setRouteTeam } = useWorkspace();
  const sessionCurrent = () => sameRecord(selectedRef.current, selection);
  const routeCurrent = () => sessionCurrent() && revisionRef.current === revision && pageRef.current===page && teamIdRef.current===teamId;
  return <TeamRoutes key={JSON.stringify([selectionKey,page,teamId,revision])}
    page={page} teamId={teamId} sessionId={selection.id} busy={busy} perform={perform} navigate={navigateWorkspace}
    currentTeam={currentTeam} isRouteCurrent={routeCurrent}
    setCurrentTeam={team=>{if(routeCurrent()){setCurrentTeam(team);writeTeamSelection(selection.id,team?.id)}}}
    setRouteTeam={team=>{if(routeCurrent())setRouteTeam(team)}}
    onInvalidSession={()=>{if(sessionCurrent())void checkSelected(selection,true)}}
    signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}}>
    {children}
  </TeamRoutes>;
}
