import React from 'react';
import TeamPage from '~/views/teams/TeamPage';
import TeamListContent from './TeamListContent.jsx';

export default function TeamList() {
  return <TeamPage>{({list,currentTeam,busy,loading,navigate,switchTeam,respond,refresh,signInAgain}) =>
    <TeamListContent {...{list,currentTeam,busy,loading,switchTeam,respond,refresh,signInAgain}}
      create={()=>navigate('team-create')} settings={id=>navigate('team-profile',id)}
      leave={id=>navigate('team-leave',id)} personal={()=>navigate('personal-workspace')}/>}</TeamPage>;
}
