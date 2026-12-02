import React from 'react';
import { Button, SettingGroup, SettingRow } from '../../components/ui/index.jsx';
import styles from './ActiveSessions.module.css';

function deviceName(agent = '') {
  const os = /Windows/i.test(agent) ? 'Windows' : /iPhone|iPad/i.test(agent) ? 'iOS' :
    /Android/i.test(agent) ? 'Android' : /Macintosh|Mac OS/i.test(agent) ? 'macOS' :
    /Linux/i.test(agent) ? 'Linux' : '';
  const browser = /Edg(?:A|iOS)?\//i.test(agent) ? 'Edge' : /OPR\//i.test(agent) ? 'Opera' :
    /Firefox|FxiOS/i.test(agent) ? 'Firefox' : /PostmanRuntime/i.test(agent) ? 'Postman' :
    /Chrome|CriOS/i.test(agent) ? 'Chrome' : /Safari/i.test(agent) ? 'Safari' : 'Unknown client';
  return os ? browser+' for '+os : browser;
}
const date=value=>value?new Date(value).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}).replace(/ (\d{4})$/,', $1'):'Unknown';
const time=value=>value?new Date(value).toLocaleString():'Unknown';
export default function ActiveSessions({sessions,busy,refresh,revoke,revokeOthers,revokeAll}){
  return <div className={styles.sessions}>
    {sessions===null?<p role="status">Session list not loaded. <Button variant="link" disabled={busy} onClick={refresh}>Refresh</Button></p>:
    <SettingGroup>{sessions.length===0?<p>No active sessions returned.</p>:sessions.map(item=>
      <SettingRow key={item.id} title={deviceName(item.userAgent)} description={item.current?'Current':'Last accessed on '+date(item.lastSeenAt)}
        action={!item.current&&<Button variant="secondary" disabled={busy} onClick={()=>revoke(item.id)}>Revoke</Button>}>
        <details className={styles.details}><summary>Session details</summary>
          <small>Sign-in: {item.authMethod} · Session #{item.id}</small>
          <small>Second factor: {item.secondFactor||'Not recorded'} · Policy: {item.mode}</small>
          <small>Expires: {time(item.expiresAt)} · Idle expires: {time(item.idleExpiresAt)}</small>
        </details>
      </SettingRow>)}</SettingGroup>}
    <div className={styles.actions}>
      <Button variant="secondary" disabled={busy||!sessions?.some(item=>!item.current)} onClick={revokeOthers}>Revoke All Other Sessions</Button>
      <Button variant="secondary" disabled={busy||!sessions?.length} onClick={revokeAll}>Sign Out Everywhere</Button>
      <Button variant="link" disabled={busy} onClick={refresh}>Refresh</Button>
    </div>
    <details className={styles.help}><summary>About active sessions</summary><small>Device names are inferred from User-Agent. These actions apply to your account; team-only access revocation is available in Teams.</small></details>
  </div>;
}
