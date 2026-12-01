import React from 'react';

// Only the server-advertised enrollment capability exposes setup controls.
export default function MFASettings({ status, busy, refresh, back, enroll, regenerate, disable }) {
  return <div className="stack">
    {status === null ? <p>MFA status is not loaded. Select Refresh to retry.</p> : <>
      <div className="session-row">
        <div><strong>Authenticator app</strong>
          <small role="status">{status.enabled ? 'Two-factor authentication is enabled' : 'Two-factor authentication is not enabled'}</small>
        </div>
      </div>
      {status.enabled && <>
        <dl><dt>Unused recovery codes</dt><dd>{status.recoveryCodesRemaining}</dd></dl>
        {status.recoveryCodesRemaining === 0 && <p className="notice">No unused recovery codes remain. Keep access to your authenticator.</p>}
      </>}
      {!status.passwordConfigured && <p>Set a BDSPro password before configuring two-factor authentication.</p>}
      {status.enrollmentAvailable === true && !status.enabled && status.passwordConfigured
        ? <button type="button" disabled={busy} onClick={enroll}>Set up authenticator</button>
        : !status.enabled && status.passwordConfigured && <small>Authenticator setup is not available in this build yet.</small>}
      {status.managementAvailable === true && status.enabled && status.passwordConfigured ? <>
        <button type="button" className="secondary" disabled={busy} onClick={regenerate}>Regenerate recovery codes</button>
        <button type="button" className="danger" disabled={busy} onClick={disable}>Disable two-factor authentication</button>
      </> : status.enabled && <small>Recovery code regeneration and disabling MFA are not available in this build yet.</small>}
    </>}
    <button type="button" className="secondary" disabled={busy} onClick={refresh}>Refresh</button>
    <button type="button" className="link" disabled={busy} onClick={back}>Back to account</button>
  </div>;
}
