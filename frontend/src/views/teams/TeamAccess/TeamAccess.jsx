import { useCopy,useLocale } from '../../../core/i18n/index.js';
import { formatDate } from '../../../core/i18n/date.js';
import React from 'react';
import { Button,SettingGroup,SettingRow } from '../../../components/ui/index.jsx';
import styles from '../Teams.module.css';
export default function TeamAccess({detail,busy,revoke,signInAgain,leave}){
  const copy=useCopy('teams.TeamAccess');
  const {locale}=useLocale(),roles=useCopy('roles'),common=useCopy('common');
  return <section><h2>{copy.team_access}</h2><p>{copy.manage_your_access_and_sessions}</p><SettingGroup>
    <SettingRow title={copy.your_role} description={roles[detail.role]||detail.role}/>
    <SettingRow title={copy.team_access_expires} description={formatDate(detail.teamAccessExpiresAt,locale)||common.unavailable} action={<Button variant="secondary" disabled={busy} onClick={signInAgain}>{copy.sign_in_again}</Button>}/>
    <SettingRow title={copy.revoke_team_sessions} description={copy.end_your_access_to_this} action={<Button variant="secondary" disabled={busy} onClick={()=>{if(window.confirm(copy.revoke_your_access_to_this))revoke()}}>{copy.revoke}</Button>}/>
    <SettingRow title={copy.leave_team} description={copy.review_membership_and_ownership_before} action={<Button variant="destructive" disabled={busy} onClick={leave}>{copy.leave}</Button>}/>
  </SettingGroup></section>;
}
