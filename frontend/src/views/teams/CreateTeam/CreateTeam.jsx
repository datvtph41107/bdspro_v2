import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import { routePath } from '~/routes/pages.js';
import CreateTeamContent from './CreateTeamContent.jsx';

export default function CreateTeam() {
  return <TeamPage>{({busy,create,back}) => <CreateTeamContent teamHrefTemplate={location.origin+routePath('team-profile').replace(':teamId','{team-id}')} busy={busy} create={create} back={back}/>}</TeamPage>;
}
