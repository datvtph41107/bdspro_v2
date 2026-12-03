import React from 'react';
import TeamPage from '../TeamPage.jsx';
import CreateTeam from '../../views/teams/CreateTeam/index.js';

export default function CreateTeamRoute() {
  return <TeamPage>{({busy,create,back}) => <CreateTeam busy={busy} create={create} back={back}/>}</TeamPage>;
}
