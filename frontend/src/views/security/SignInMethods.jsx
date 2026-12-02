import React from 'react';
import {Button, SettingGroup, SettingRow} from '../../components/ui/index.jsx';

export default function SignInMethods({ methods, busy, refresh, link, unlink, password, back }) {
  return <div className="stack">
    {methods === null ? <p>Sign-in methods not loaded. Select Refresh to retry.</p> : <>
      <SettingGroup title="Available sign-in methods">
        <SettingRow title="Password" description={methods.password.configured ? 'Configured' : 'Not set'}
          action={<Button type="button" variant="secondary" disabled={busy} onClick={() => password(methods.password.configured)}>{methods.password.configured ? 'Change' : 'Set a password'}</Button>}/>
        <SettingRow title="Google" description={methods.google.connected ? 'Connected' : 'Not connected'}
          action={methods.google.connected
            ? <Button type="button" variant="secondary" disabled={busy || !methods.canUnlinkGoogle} onClick={unlink}>Disconnect</Button>
            : <Button type="button" variant="secondary" disabled={busy || !methods.google.available || !methods.password.configured} onClick={link}>Connect</Button>}>
          {!methods.google.available && <small>Google sign-in is currently unavailable.</small>}
        </SettingRow>
      </SettingGroup>
      {methods.google.connected && !methods.canUnlinkGoogle && <p>Google is your only configured sign-in method. Set a BDSPro password before disconnecting Google.</p>}
      <small>Connecting or disconnecting Google ends all existing BDSPro sessions. Disconnecting here does not revoke access at Google. After disconnecting, use your BDSPro email and password. A subsequent Google signup may create a separate account if its email is not registered.</small>
      <small>To reconnect, the verified Google email must match your current BDSPro email.</small>
      <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">Manage permissions in your Google Account ↗</a>
    </>}
    <Button type="button" variant="secondary" disabled={busy} onClick={refresh}>Refresh</Button>
    <Button type="button" variant="link" disabled={busy} onClick={back}>Back to account</Button>
  </div>;
}
