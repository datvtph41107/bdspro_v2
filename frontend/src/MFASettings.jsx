import React from 'react';

// Read-only in this build. Enrollment and credential mutation routes remain
// private until key lifecycle and complete client acceptance.
export default function MFASettings({ status, busy, refresh, back }) {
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
      <small>Authenticator setup, recovery code regeneration and disabling MFA are not available in this build yet.</small>
    </>}
    <button type="button" className="secondary" disabled={busy} onClick={refresh}>Refresh</button>
    <button type="button" className="link" disabled={busy} onClick={back}>Back to account</button>
  </div>;
}
