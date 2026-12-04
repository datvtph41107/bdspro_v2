import { useResources } from '../../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Button } from '../../../../components/ui/Button/index.js';
import { Checkbox } from '../../../../components/ui/Input/index.js';
import { downloadBlob } from '../../../../core/browser/download.js';

// Raw recovery codes are an ephemeral response. Never fetch them again,
// serialize them into session metadata, or send them to a download service.
export default function RecoveryCodes({ codes, busy, message, done }) {
  const copy=useResources($ => $.security.RecoveryCodes);
  const [saved, setSaved] = useState(false);

  function download() {
    const file = new Blob([
      'BDSPro recovery codes\nKeep these codes private. Each code can be used once.\n\n',
      codes.join('\n'), '\n',
    ], { type: 'text/plain;charset=utf-8' });
    downloadBlob(file, 'bdspro-recovery-codes.txt');
  }

  return <div className="stack">
    <h3>{copy.save_your_recovery_codes}</h3>
    <p>{message}{copy.these_codes_are_shown_once}</p>
    <ul aria-label={copy.recovery_codes}>{codes.map(value => <li key={value}><code>{value}</code></li>)}</ul>
    <Button type="button" variant="secondary" disabled={busy} onClick={download}>{copy.download_recovery_codes}</Button>
    <small>{copy.the_downloaded_file_contains_secret}</small>
    <label><Checkbox checked={saved} disabled={busy} onChange={e => setSaved(e.target.checked)} />{copy.i_have_saved_my_recovery}</label>
    <Button type="button" disabled={busy || !saved} onClick={done}>{copy.done}</Button>
  </div>;
}
