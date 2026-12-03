import React from 'react';
import { useNavigation, useSession, useFeedback, useAuth } from '../../app/context.js';
import { useWorkspace } from '../workspace-context.js';
import { sameRecord } from '../../core/session/session-store.js';
import { writeTeamSelection } from '../../core/session/team-selection.js';
import TeamRoutes from '../../views/teams/TeamRoutes/index.js';
import Screen from '../../views/teams/TeamMembers/index.js';

export default function TeamMembersRoute() {
  const { page, teamId, pageRef, teamIdRef, navigate, navigateWorkspace } = useNavigation();
  const { selection, selectionKey, selectedRef, user, checkSelected, addAccount } = useSession();
  const { busy, perform } = useFeedback();
  const { email, setEmail } = useAuth();
  const { currentTeam, setCurrentTeam, setRouteTeam } = useWorkspace();
  return (
    <TeamRoutes Screen={Screen} key={JSON.stringify([selectionKey,page,teamId])} page={page} teamId={teamId} sessionId={selection.id} busy={busy} perform={perform} navigate={navigateWorkspace}
              currentTeam={currentTeam} setCurrentTeam={team=>{if(!sameRecord(selectedRef.current,selection))return;setCurrentTeam(team);writeTeamSelection(selection.id,team?.id)}}
              setRouteTeam={team=>{if(sameRecord(selectedRef.current,selection)&&pageRef.current===page&&teamIdRef.current===teamId)setRouteTeam(team)}}
              onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}}
              signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}}/>
  );
}
