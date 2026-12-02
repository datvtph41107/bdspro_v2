import React, { useState } from 'react';
import {Button, Input} from '../../../components/ui/index.jsx';

// Raw recovery codes are an ephemeral response. Never fetch them again,
// serialize them into session metadata, or send them to a download service.
export default function RecoveryCodes({ codes, busy, message, done }) {
  const [saved, setSaved] = useState(false);

  function download() {
    const file = new Blob([
      'BDSPro recovery codes\nKeep these codes private. Each code can be used once.\n\n',
      codes.join('\n'), '\n',
    ], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    try {
      link.href = url;
      link.download = 'bdspro-recovery-codes.txt';
      document.body.appendChild(link);
      link.click();
    } finally {
      link.remove();
      URL.revokeObjectURL(url);
    }
  }

  return <div className="stack">
    <h3>Save your recovery codes</h3>
    <p>{message} These codes are shown once; each can be used once. Store them securely before continuing.</p>
    <ul aria-label="Recovery codes">{codes.map(value => <li key={value}><code>{value}</code></li>)}</ul>
    <Button type="button" variant="secondary" disabled={busy} onClick={download}>Download recovery codes</Button>
    <small>The downloaded file contains secret codes in plaintext. Keep it in a private location, preferably a password manager.</small>
    <label><Input type="checkbox" checked={saved} disabled={busy} onChange={e => setSaved(e.target.checked)} /> I have saved my recovery codes</label>
    <Button type="button" disabled={busy || !saved} onClick={done}>Done</Button>
  </div>;
}
