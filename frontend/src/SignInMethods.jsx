import React from 'react';
import {Button} from './ui/index.jsx';

export default function SignInMethods({ methods, busy, refresh, link, unlink, password, back }) {
  return <div className="stack">
    {methods === null ? <p>Sign-in methods not loaded. Select Refresh to retry.</p> : <>
      <div className="session-row">
        <div><strong>Password</strong><small>{methods.password.configured ? 'Configured' : 'Not set'}</small></div>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => password(methods.password.configured)}>{methods.password.configured ? 'Change' : 'Set a password'}</Button>
      </div>
      <div className="session-row">
        <div><strong>Google</strong><small>{methods.google.connected ? 'Connected' : 'Not connected'}</small>
          {!methods.google.available && <small>Google sign-in is currently unavailable.</small>}
        </div>
        {methods.google.connected
          ? <Button type="button" variant="secondary" disabled={busy || !methods.canUnlinkGoogle} onClick={unlink}>Disconnect</Button>
          : <Button type="button" variant="secondary" disabled={busy || !methods.google.available || !methods.password.configured} onClick={link}>Connect</Button>}
      </div>
      {methods.google.connected && !methods.canUnlinkGoogle && <p>Google is your only configured sign-in method. Set a BDSPro password before disconnecting Google.</p>}
      <small>Connecting or disconnecting Google ends all existing BDSPro sessions. Disconnecting here does not revoke access at Google. After disconnecting, use your BDSPro email and password. A subsequent Google signup may create a separate account if its email is not registered.</small>
      <small>To reconnect, the verified Google email must match your current BDSPro email.</small>
      <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">Manage permissions in your Google Account ↗</a>
    </>}
    <Button type="button" variant="secondary" disabled={busy} onClick={refresh}>Refresh</Button>
    <Button type="button" variant="link" disabled={busy} onClick={back}>Back to account</Button>
  </div>;
}
