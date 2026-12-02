import React from 'react';
import { Button,SettingGroup,SettingRow } from '../../components/ui/index.jsx';
import styles from './Teams.module.css';
export default function TeamAccess({detail,busy,revoke,signInAgain,leave}){
  return <section><h2>Team access</h2><p>Manage your access and sessions for this team.</p><SettingGroup>
    <SettingRow title="Your role" description={detail.role}/>
    <SettingRow title="Team access expires" description={detail.teamAccessExpiresAt?new Date(detail.teamAccessExpiresAt).toLocaleString():'Unavailable'} action={<Button variant="secondary" disabled={busy} onClick={signInAgain}>Sign in again</Button>}/>
    <SettingRow title="Revoke team sessions" description="End your access to this team on eligible sessions. Personal sessions stay active." action={<Button variant="secondary" disabled={busy} onClick={()=>{if(window.confirm('Revoke your access to this team on all eligible sessions?'))revoke()}}>Revoke</Button>}/>
    <SettingRow title="Leave team" description="Review membership and ownership before leaving." action={<Button variant="destructive" disabled={busy} onClick={leave}>Leave</Button>}/>
  </SettingGroup></section>;
}
