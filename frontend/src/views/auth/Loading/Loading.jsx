import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { useSessionActions, useOperation } from '~/app/context.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';

export default function Loading() {
  const heading = usePageCopy();
  const { retrySelection, openAccountChooser } = useSessionActions();
  const { busy } = useOperation();
  const copy = useResources($ => $.app.App);
  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <div className="stack"><p>{copy.checking_account_information}</p><Button variant="secondary" disabled={busy} onClick={retrySelection}>{copy.retry}</Button><Button variant="link" disabled={busy} onClick={openAccountChooser}>{copy.switch_account}</Button></div>
    </>
  );
}
