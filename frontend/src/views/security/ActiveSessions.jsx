import React from 'react';
import {Button} from '../../components/ui/index.jsx';

function deviceName(agent = '') {
  const os = /Windows/i.test(agent) ? 'Windows' : /iPhone|iPad/i.test(agent) ? 'iOS' :
    /Android/i.test(agent) ? 'Android' : /Macintosh|Mac OS/i.test(agent) ? 'macOS' :
    /Linux/i.test(agent) ? 'Linux' : '';
  const browser = /Edg(?:A|iOS)?\//i.test(agent) ? 'Edge' : /OPR\//i.test(agent) ? 'Opera' :
    /Firefox|FxiOS/i.test(agent) ? 'Firefox' : /Chrome|CriOS/i.test(agent) ? 'Chrome' :
    /Safari/i.test(agent) ? 'Safari' : /PostmanRuntime/i.test(agent) ? 'Postman' : 'Unknown client';
  return os ? browser + ' for ' + os : browser;
}
const time = value => value ? new Date(value).toLocaleString() : 'Unknown';

export default function ActiveSessions({ sessions, busy, refresh, revoke, revokeOthers, revokeAll, back }) {
  return <div className="stack sessions-panel">
    <p className="sessions-description">The list of sessions signed into your account. Revoke any session you no longer use or recognize.</p>
    <div className="session-toolbar"><Button type="button" variant="secondary" disabled={busy} onClick={refresh}>Refresh</Button></div>
    {sessions === null ? <p>Session list not loaded. Select Refresh to retry.</p> : sessions.length === 0 ? <p>No active sessions returned.</p> :
      sessions.map(item => <div className="session-row" key={item.id}>
        <div><strong>{deviceName(item.userAgent)}</strong>
          <small>{item.current ? 'Current' : 'Last accessed ' + time(item.lastSeenAt)}</small>
          <small>Sign-in method: {item.authMethod} · Session #{item.id}</small>
          <small>Second factor at sign-in: {item.secondFactor === 'totp' ? 'Authenticator' : item.secondFactor === 'recovery' ? 'Recovery code' : item.secondFactor === 'none' ? 'None' : 'Not recorded'}</small>
          <small>Session policy: {item.mode === 'remembered' ? 'Stay signed in' : item.mode === 'short' ? 'Short session' : 'Legacy'}</small>
          <small>Expires: {time(item.expiresAt)}</small>
          <small>Idle expires: {time(item.idleExpiresAt)}</small>
        </div>
        {!item.current && <Button type="button" variant="secondary" disabled={busy} onClick={() => revoke(item.id)}>Revoke</Button>}
      </div>)}
    <Button type="button" variant="secondary" disabled={busy || !sessions?.some(item => !item.current)} onClick={revokeOthers}>Revoke all other sessions</Button>
    <Button type="button" variant="danger" disabled={busy} onClick={revokeAll}>Sign out everywhere</Button>
    <Button type="button" variant="link" disabled={busy} onClick={back}>Back to account</Button>
    <small>Device names are inferred from User-Agent, not verified device identity.</small>
  </div>;
}
