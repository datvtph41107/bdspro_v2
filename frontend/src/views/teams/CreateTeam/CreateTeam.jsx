import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import { routePath, TeamProfileRoute } from '~/routes/pages.js';
import CreateTeamContent from './CreateTeamContent.jsx';

export default function CreateTeam() {
  return <TeamPage>{({busy,create,back}) => <CreateTeamContent teamHrefTemplate={location.origin+routePath(TeamProfileRoute.id).replace(':teamId','{team-id}')} busy={busy} create={create} back={back}/>}</TeamPage>;
}
