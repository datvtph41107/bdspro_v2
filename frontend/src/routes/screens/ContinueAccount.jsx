import React from 'react';
import { useSession, useFeedback } from '../../app/context.js';
import { useResources } from '../../core/i18n/index.js';
import { Button } from '../../components/ui/Button/index.js';
import ContinueAccount from '../../views/auth/ContinueAccount/index.js';

export default function ContinueAccountRoute() {
  const { available, verifiedCandidates, candidateUnavailable, candidatesPending, chooserWaiting, verifyCandidates, addAccount, continueSession } = useSession();
  const { busy, perform } = useFeedback();
  const copy = useResources().app.App;
  return (
    chooserWaiting ? <div className="stack">
              {candidateUnavailable&&!candidatesPending?<><p role="alert">{copy.the_request_could_not_be}</p><Button disabled={busy} onClick={()=>perform(()=>verifyCandidates())}>{copy.retrySessionCheck}</Button></>:<p role="status">{copy.checkingSessions}</p>}
              <Button variant="link" disabled={busy} onClick={addAccount}>{copy.return_to_sign_in}</Button>
            </div> : <ContinueAccount available={verifiedCandidates} busy={busy} select={record=>perform(()=>continueSession(record))} addAccount={addAccount}/>
  );
}
