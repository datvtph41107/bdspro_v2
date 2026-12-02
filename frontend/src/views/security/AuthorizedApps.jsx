import React from 'react';
import { Button, SettingGroup, SettingRow } from '../../components/ui/index.jsx';

export default function AuthorizedApps({methods,busy,refresh,link,unlink,password,back}){
  return <div>
    {methods===null?<p>Connected provider information is not loaded. <Button variant="link" disabled={busy} onClick={refresh}>Refresh</Button></p>:
      <SettingGroup>
        <SettingRow title="Google" description={methods.google.connected?'Connected for BDSPro sign-in.':'Not connected.'}
          action={methods.google.connected?<Button variant="secondary" disabled={busy||!methods.canUnlinkGoogle} onClick={unlink}>Disconnect</Button>:<Button variant="secondary" disabled={busy||!methods.google.available||!methods.password.configured} onClick={link}>Connect</Button>}>
          {!methods.password.configured&&<small>Set a BDSPro password before connecting or disconnecting this provider. <Button variant="link" disabled={busy} onClick={()=>password(false)}>Set password</Button></small>}
          {!methods.google.available&&<small>Google sign-in is currently unavailable.</small>}
        </SettingRow>
      </SettingGroup>}
    <p><small>Google is a sign-in provider, not a third-party BDSPro API grant. Connecting or disconnecting ends existing sessions. BDSPro does not revoke Google's own consent.</small></p>
    <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">Manage permissions in your Google Account ↗</a>
  </div>;
}
