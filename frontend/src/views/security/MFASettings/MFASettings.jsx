import LoadingIndicator from '~/components/ui/LoadingIndicator';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React from 'react';
import { useAccountRead } from '~/hooks/useAccountRead.js';
import ReadFailure from '~/components/ui/ReadFailure';
import { useSession } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useOperation } from '~/app/context.js';
import styles from './MFASettings.module.css';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../../../components/ui/Button/index.js';

// Only the server-advertised enrollment capability exposes setup controls.

export default function MFASettings() {
  const heading = usePageCopy();
  const { navigate } = useNavigation();
  const { user } = useSession();
  const { busy } = useOperation();
  const read = useAccountRead({
    reader: async () => (await import('~/services/mfaService.js')).mfaService.mfaStatus,
    enabled: Boolean(user),
  });
  const status = read.data;
  const { loading, refresh } = read;
  function enroll() {
    if (read.isReady() && status?.enrollmentAvailable === true && !status.enabled) navigate(routePrivate.mfaEnrollment.id);
  }
  function regenerate() {
    if (read.isReady() && status?.managementAvailable === true) navigate(routePrivate.mfaRegenerate.id);
  }
  function disable() {
    if (read.isReady() && status?.managementAvailable === true) navigate(routePrivate.mfaDisable.id);
  }
  function back() { navigate(routePrivate.account.id); }
  const common = useResources($ => $.common);
  const copy = useResources($ => $.security.MFASettings);
  return <>
    <PageHeading {...heading}/>
    <PageFeedback/>
    <ReadFailure failure={read.failure}/>
    <div className="stack">
    {loading ? <LoadingIndicator variant="skeleton" label={common.loading}/> : status === null ? <p role="status">{copy.could_not_determine_your_two}</p> : <>
      <div className={styles.sessionRow}>
        <div><strong>{copy.authenticator_app}</strong>
          <small role="status">{status.enabled ? copy.two_factor_authentication_is_enabled : copy.two_factor_authentication_is_not}</small>
        </div>
      </div>
      {status.enabled && <>
        <dl className={styles.recoveryCount}><dt>{copy.unused_recovery_codes}</dt><dd>{status.recoveryCodesRemaining}</dd></dl>
        {status.recoveryCodesRemaining === 0 && <p className="notice">{copy.no_unused_recovery_codes_remain}</p>}
      </>}
      {!status.passwordConfigured && <p>{copy.set_a_bdspro_password_before}</p>}
      {status.enrollmentAvailable === true && !status.enabled && status.passwordConfigured
        ? <Button type="button" disabled={busy} onClick={enroll}>{copy.enable_2fa}</Button>
        : !status.enabled && status.passwordConfigured && <small>{copy.new_authenticator_setup_is_currently}</small>}
      {status.managementAvailable === true && status.enabled && status.passwordConfigured ? <>
        <Button type="button" variant="secondary" disabled={busy} onClick={regenerate}>{copy.regenerate_recovery_codes}</Button>
        <Button type="button" variant="danger" disabled={busy} onClick={disable}>{copy.disable_two_factor_authentication}</Button>
      </> : status.enabled && <small>{copy.recovery_code_regeneration_and_disabling}</small>}
    </>}
    <Button type="button" variant="secondary" disabled={busy||loading} onClick={refresh}>{common.refresh}</Button>
    <Button type="button" variant="link" disabled={busy} onClick={back}>{copy.back_to_account}</Button>
  </div>
  </>;
}
