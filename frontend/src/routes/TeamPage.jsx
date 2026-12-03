import React from 'react';
import { useNavigation, useSession, useFeedback, useAuth } from '../app/context.js';
import { useWorkspace } from './workspace-context.js';
import { sameRecord } from '../core/session/session-store.js';
import { writeTeamSelection } from '../core/session/team-selection.js';
import TeamRoutes from '../views/teams/TeamRoutes/index.js';

// Bind the selected account and workspace label once for every team route.
export default function TeamPage({ children }) {
  const { page, pageRef, teamId, teamIdRef, navigateWorkspace } = useNavigation();
  const { selection, selectionKey, selectedRef, checkSelected, addAccount } = useSession();
  const { busy, perform } = useFeedback();
  const { setEmail } = useAuth();
  const { currentTeam, setCurrentTeam, setRouteTeam } = useWorkspace();
  const current = () => sameRecord(selectedRef.current, selection);
  return <TeamRoutes key={JSON.stringify([selectionKey,page,teamId])}
    page={page} teamId={teamId} sessionId={selection.id} busy={busy} perform={perform} navigate={navigateWorkspace}
    currentTeam={currentTeam}
    setCurrentTeam={team=>{if(current()){setCurrentTeam(team);writeTeamSelection(selection.id,team?.id)}}}
    setRouteTeam={team=>{if(current()&&pageRef.current===page&&teamIdRef.current===teamId)setRouteTeam(team)}}
    onInvalidSession={()=>{if(current())void checkSelected(selection,true)}}
    signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}}>
    {children}
  </TeamRoutes>;
}
