import { useCopy } from '../../../core/i18n/index.js';
import React from 'react';
import { Button, SettingGroup, SettingRow } from '../../../components/ui/index.jsx';

export default function AuthorizedApps({methods,busy,refresh,link,unlink,password,back}){
  const copy=useCopy('security.AuthorizedApps');
  return <div>
    {methods===null?<p>{copy.connected_provider_information_is_not}<Button variant="link" disabled={busy} onClick={refresh}>{copy.refresh}</Button></p>:
      <SettingGroup>
        <SettingRow title={copy.google} description={methods.google.connected?copy.connected_for_bdspro_sign_in:copy.not_connected}
          action={methods.google.connected?<Button variant="secondary" disabled={busy||!methods.canUnlinkGoogle} onClick={unlink}>{copy.disconnect}</Button>:<Button variant="secondary" disabled={busy||!methods.google.available||!methods.password.configured} onClick={link}>{copy.connect}</Button>}>
          {!methods.password.configured&&<small>{copy.set_a_bdspro_password_before}<Button variant="link" disabled={busy} onClick={()=>password(false)}>{copy.set_password}</Button></small>}
          {!methods.google.available&&<small>{copy.google_sign_in_is_currently}</small>}
        </SettingRow>
      </SettingGroup>}
    <p><small>{copy.google_is_a_sign_in}</small></p>
    <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">Manage permissions in your Google Account ↗</a>
  </div>;
}
