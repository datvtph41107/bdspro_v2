import React from 'react';
import {Button} from '../../components/ui/index.jsx';

// Only the server-advertised enrollment capability exposes setup controls.
export default function MFASettings({ status, busy, refresh, back, enroll, regenerate, disable }) {
  return <div className="stack">
    {status === null ? <p>Could not determine your two-factor authentication status yet. Select Refresh to check again.</p> : <>
      <div className="session-row">
        <div><strong>Authenticator app</strong>
          <small role="status">{status.enabled ? 'Two-factor authentication is enabled' : 'Two-factor authentication is not enabled'}</small>
        </div>
      </div>
      {status.enabled && <>
        <dl><dt>Unused recovery codes</dt><dd>{status.recoveryCodesRemaining}</dd></dl>
        {status.recoveryCodesRemaining === 0 && <p className="notice">No unused recovery codes remain. Keep access to your authenticator.</p>}
      </>}
      {!status.passwordConfigured && <p>Set a BDSPro password before configuring two-factor authentication. Return to Account and select Set Password.</p>}
      {status.enrollmentAvailable === true && !status.enabled && status.passwordConfigured
        ? <Button type="button" disabled={busy} onClick={enroll}>Enable 2FA</Button>
        : !status.enabled && status.passwordConfigured && <small>New authenticator setup is currently unavailable for this account or deployment. Contact your administrator to check whether MFA enrollment is enabled and an active encryption key is configured.</small>}
      {status.managementAvailable === true && status.enabled && status.passwordConfigured ? <>
        <Button type="button" variant="secondary" disabled={busy} onClick={regenerate}>Regenerate recovery codes</Button>
        <Button type="button" variant="danger" disabled={busy} onClick={disable}>Disable two-factor authentication</Button>
      </> : status.enabled && <small>Recovery code regeneration and disabling MFA are currently unavailable for this account or deployment. Contact your administrator.</small>}
    </>}
    <Button type="button" variant="secondary" disabled={busy} onClick={refresh}>Refresh</Button>
    <Button type="button" variant="link" disabled={busy} onClick={back}>Back to account</Button>
  </div>;
}
