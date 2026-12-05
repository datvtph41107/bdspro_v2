import LoadingIndicator from '~/components/ui/LoadingIndicator';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate, routePublic } from '~/config/routes.config.js';
import React from 'react';
import { useAccountRead } from '~/hooks/useAccountRead.js';
import ReadFailure from '~/components/ui/ReadFailure';
import { useSession } from '~/redux/hooks.js';
import { useDispatch } from 'react-redux';
import { setEmail } from '~/redux/slices/authentication.slice.js';
import { useNavigation } from '~/routes/context.js';
import { useOperation } from '~/app/context.js';
import { useGoogleAccount } from '~/app/authentication/context.js';
import { Anchor } from '../../../components/ui/Anchor/index.js';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';
import { SettingGroup, SettingRow } from '../../../components/ui/Settings/index.js';


export default function AuthorizedApps() {
  const heading = usePageCopy();
  const { navigate } = useNavigation();
  const { selection, user } = useSession();
  const { busy, perform } = useOperation();
  const dispatch = useDispatch();
  const { startGoogle } = useGoogleAccount();
  const read = useAccountRead({
    reader: async () => (await import('~/services/accountService.js')).accountService.signInMethods,
    enabled: Boolean(user),
  });
  const methods = read.data;
  const { loading, refresh } = read;
  function link() {
    if (read.isReady()) return perform(() => startGoogle('link'), undefined, { isCurrent: read.isReady });
  }
  function unlink() {
    if (read.isReady()) navigate(routePrivate.googleUnlink.id);
  }
  function password(configured) {
    if (!read.isReady()) return;
    if (configured) navigate(routePrivate.changePassword.id);
    else {
      navigate(routePublic.forgotPassword.id);
      dispatch(setEmail(user?.email || selection?.user.email || ''));
    }
  }
  const copy = useResources($ => $.security.AuthorizedApps);
  const common = useResources($ => $.common);
  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    <ReadFailure failure={read.failure}/>
    <div>
    {loading?<LoadingIndicator variant="skeleton" label={common.loading}/>:methods===null?<p role="status">{copy.connected_provider_information_is_not}<Button variant="link" disabled={busy} onClick={refresh}>{copy.refresh}</Button></p>:
      <SettingGroup>
        <SettingRow title={copy.google} description={methods.google.connected?copy.connected_for_bdspro_sign_in:copy.not_connected}
          action={methods.google.connected?<Button variant="secondary" disabled={busy||!methods.canUnlinkGoogle} onClick={unlink}>{copy.disconnect}</Button>:<Button variant="secondary" disabled={busy||!methods.google.available||!methods.password.configured} onClick={link}>{copy.connect}</Button>}>
          {!methods.password.configured&&<small>{copy.set_a_bdspro_password_before}<Button variant="link" disabled={busy} onClick={()=>password(false)}>{copy.set_password}</Button></small>}
          {!methods.google.available&&<small>{copy.google_sign_in_is_currently}</small>}
        </SettingRow>
      </SettingGroup>}
    <p><small>{copy.google_is_a_sign_in}</small></p>
    <Anchor href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">{copy.manageGooglePermissions}</Anchor>
  </div>
  </>;
}
