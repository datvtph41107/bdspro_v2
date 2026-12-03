import React from 'react';
import TeamPage from '../TeamPage.jsx';
import TeamAccess from '../../views/teams/TeamAccess/index.js';

export default function TeamAccessRoute() {
  return <TeamPage>{({teamId,detail,busy,signInAgain,navigate,revoke}) =>
    <TeamAccess detail={detail} busy={busy} signInAgain={signInAgain} leave={()=>navigate('team-leave',teamId)} revoke={revoke}/>}</TeamPage>;
}
