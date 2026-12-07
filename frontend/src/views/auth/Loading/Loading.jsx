import { useAppSelector } from '~/redux/hooks.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { selectFailure, selectBusy } from '~/redux/slices/operation.slice.ts';
import LoadingIndicator from '~/components/ui/LoadingIndicator';
import { useSessionActions } from '~/app/context.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';

export default function Loading() {
  const heading = usePageCopy();
  const { retrySelection, openAccountChooser } = useSessionActions();
  const busy = useAppSelector(selectBusy);
  const failure = useAppSelector(selectFailure);
  const copy = useResources($ => $.app.App);
  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <div className="stack">{failure ? <Button variant="secondary" disabled={busy} onClick={retrySelection}>{copy.retry}</Button> : <LoadingIndicator label={copy.checking_account_information}/>}<Button variant="link" disabled={busy} onClick={openAccountChooser}>{copy.switch_account}</Button></div>
    </>
  );
}
