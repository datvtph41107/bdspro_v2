import { Anchor } from '../../../components/ui/Anchor/index.js';
import { useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { SettingGroup, SettingRow } from '../../../components/ui/Settings/index.js';

export default function AuthorizedApps({methods,busy,loading,refresh,link,unlink,password}){
  const copy = useResources('security', 'AuthorizedApps');
  const common = useResources('common');
  return <div>
    {loading?<p role="status">{common.loading}</p>:methods===null?<p role="status">{copy.connected_provider_information_is_not}<Button variant="link" disabled={busy} onClick={refresh}>{copy.refresh}</Button></p>:
      <SettingGroup>
        <SettingRow title={copy.google} description={methods.google.connected?copy.connected_for_bdspro_sign_in:copy.not_connected}
          action={methods.google.connected?<Button variant="secondary" disabled={busy||!methods.canUnlinkGoogle} onClick={unlink}>{copy.disconnect}</Button>:<Button variant="secondary" disabled={busy||!methods.google.available||!methods.password.configured} onClick={link}>{copy.connect}</Button>}>
          {!methods.password.configured&&<small>{copy.set_a_bdspro_password_before}<Button variant="link" disabled={busy} onClick={()=>password(false)}>{copy.set_password}</Button></small>}
          {!methods.google.available&&<small>{copy.google_sign_in_is_currently}</small>}
        </SettingRow>
      </SettingGroup>}
    <p><small>{copy.google_is_a_sign_in}</small></p>
    <Anchor href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">{copy.manageGooglePermissions}</Anchor>
  </div>;
}
