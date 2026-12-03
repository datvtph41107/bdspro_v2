import React from 'react';
import TeamPage from '../TeamPage.jsx';
import { routePath } from '../pages.js';
import CreateTeam from '../../views/teams/CreateTeam/index.js';

export default function CreateTeamRoute() {
  return <TeamPage>{({busy,create,back}) => <CreateTeam teamHrefTemplate={location.origin+routePath('team-profile').replace(':teamId','{team-id}')} busy={busy} create={create} back={back}/>}</TeamPage>;
}
