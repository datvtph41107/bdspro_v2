import React from 'react';
import { useSession, useFeedback } from '../../app/context.js';
import { useResources } from '../../core/i18n/index.js';
import { Button } from '../../components/ui/Button/index.js';

export default function LoadingRoute() {
  const { retrySelection, openAccountChooser } = useSession();
  const { busy } = useFeedback();
  const copy = useResources().app.App;
  return (
    <div className="stack"><p>{copy.checking_account_information}</p><Button variant="secondary" disabled={busy} onClick={retrySelection}>{copy.retry}</Button><Button variant="link" disabled={busy} onClick={openAccountChooser}>{copy.switch_account}</Button></div>
  );
}
