import React from 'react';
import { useSessionCandidates, useSessionActions, useOperation } from '~/app/context.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import ContinueAccountContent from './ContinueAccountContent.jsx';

export default function ContinueAccount() {
  const { verifiedCandidates, candidateUnavailable, candidatesPending, chooserWaiting } = useSessionCandidates();
  const { retryCandidateCheck, addAccount, continueSession } = useSessionActions();
  const { busy } = useOperation();
  const copy = useResources().app.App;
  return (
    chooserWaiting ? <div className="stack">
              {candidateUnavailable&&!candidatesPending?<><p role="alert">{copy.the_request_could_not_be}</p><Button disabled={busy} onClick={retryCandidateCheck}>{copy.retrySessionCheck}</Button></>:<p role="status">{copy.checkingSessions}</p>}
              <Button variant="link" disabled={busy} onClick={addAccount}>{copy.return_to_sign_in}</Button>
            </div> : <ContinueAccountContent available={verifiedCandidates} busy={busy} select={continueSession} addAccount={addAccount}/>
  );
}
