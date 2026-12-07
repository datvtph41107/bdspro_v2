import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { useAppSelector } from '~/redux/hooks.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePublic } from '~/config/routes.config.ts';
import React from 'react';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';

export default function RegistrationVerified() {
  const heading = usePageCopy();
  const { navigate } = useNavigationActions();
  const busy = useAppSelector(selectBusy);
  const copy = useResources($ => $.auth.RegistrationVerified);
  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <div className="stack"><p role="status">{copy.emailVerified}</p><Button type="button" disabled={busy} onClick={() => { navigate(routePublic.signIn.id); }}>{copy.continue_to_sign_in}</Button></div>
    </>
  );
}
