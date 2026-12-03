import React from 'react';
import TeamPage from '../TeamPage.jsx';
import TeamList from '../../views/teams/TeamList/index.js';

export default function TeamListRoute() {
  return <TeamPage>{({list,currentTeam,busy,loading,navigate,switchTeam,respond,refresh,signInAgain}) =>
    <TeamList {...{list,currentTeam,busy,loading,switchTeam,respond,refresh,signInAgain}}
      create={()=>navigate('team-create')} settings={id=>navigate('team-profile',id)}
      leave={id=>navigate('team-leave',id)} personal={()=>navigate('personal-workspace')}/>}</TeamPage>;
}
