import { CreateTeamRoute, TeamProfileRoute, LeaveTeamRoute, PersonalWorkspaceRoute } from '~/routes/pages.js';
import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import TeamListContent from './TeamListContent.jsx';

export default function TeamList() {
  return <TeamPage>{({list,currentTeam,busy,loading,navigate,switchTeam,respond,refresh,signInAgain}) =>
    <TeamListContent {...{list,currentTeam,busy,loading,switchTeam,respond,refresh,signInAgain}}
      create={()=>navigate(CreateTeamRoute.id)} settings={id=>navigate(TeamProfileRoute.id, { teamId: id })}
      leave={id=>navigate(LeaveTeamRoute.id, { teamId: id })} personal={()=>navigate(PersonalWorkspaceRoute.id)}/>}</TeamPage>;
}
