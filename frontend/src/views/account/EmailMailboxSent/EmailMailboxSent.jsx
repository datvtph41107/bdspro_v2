import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { useAppSelector } from '~/redux/hooks.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.ts';
import React from 'react';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';

export default function EmailMailboxSent() {
  const heading = usePageCopy();
  const { navigate } = useNavigationActions();
  const busy = useAppSelector(selectBusy);
  const copy = useResources($ => $.account.EmailVerification);
  const appCopy = useResources($ => $.app.App);
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <div className="stack"><p>{copy.open_the_security_link_in}</p><Button type="button" variant="link" disabled={busy} onClick={() => navigate(routePrivate.account.id)}>{appCopy.return_to_account}</Button></div>
    </>
  );
}
