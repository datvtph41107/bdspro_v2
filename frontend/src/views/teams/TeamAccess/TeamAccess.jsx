import React from 'react';
import TeamPage from '~/routes/TeamPage.jsx';
import TeamAccessContent from './TeamAccessContent.jsx';

export default function TeamAccess() {
  return <TeamPage>{({teamId,detail,busy,signInAgain,navigate,revoke}) =>
    <TeamAccessContent detail={detail} busy={busy} signInAgain={signInAgain} leave={()=>navigate('team-leave',teamId)} revoke={revoke}/>}</TeamPage>;
}
