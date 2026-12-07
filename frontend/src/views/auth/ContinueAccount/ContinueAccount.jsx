import React from 'react';
import { useSessionCandidates, useAppSelector } from '~/redux/hooks.ts';
import { useSessionActions } from '~/app/context.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import LoadingIndicator from '~/components/ui/LoadingIndicator';
import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { PageFeedback } from '~/layouts/PageFrame';

// /continue resolves the current browser context. It is not a list of
// independent authentication credentials or a workspace selector.
export default function ContinueAccount() {
  const {candidateUnavailable,candidatesPending}=useSessionCandidates();
  const {retryCandidateCheck}=useSessionActions();
  const busy=useAppSelector(selectBusy);
  const copy=useResources($=>$.app.App);
  return <><PageFeedback/><div className="stack">
    {candidateUnavailable&&!candidatesPending?<>
      <p role="alert">{copy.the_request_could_not_be}</p>
      <Button variant="secondary" disabled={busy} onClick={retryCandidateCheck}>{copy.retrySessionCheck}</Button>
    </>:<LoadingIndicator label={copy.checkingSessions}/>}
  </div></>;
}
