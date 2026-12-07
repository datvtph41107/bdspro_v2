import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { useAppSelector } from '~/redux/hooks.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePublic } from '~/config/routes.config.ts';
import React from 'react';
import { selectEmail } from '~/redux/slices/authentication.slice.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useAuthentication } from '~/app/authentication/context.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';

export default function RegistrationLink() {
  const heading = usePageCopy();
  const { navigate } = useNavigationActions();
  const busy = useAppSelector(selectBusy);
  const email = useAppSelector(selectEmail);
  const { registration } = useAuthentication();
  const copy = useResources($ => $.auth.RegistrationLink);
  const returnToSignIn = useResources($ => $.app.App.return_to_sign_in);
  return (
    <>
      <PageHeading {...heading}/><PageFeedback/>
      <div className="stack"><p>{email}</p><Button type="button" disabled={busy} onClick={()=>registration.verifyLink(email)}>{copy.verify_email}</Button><small>{copy.if_you_opened_this_link}</small><Button type="button" variant="link" disabled={busy} onClick={() => navigate(routePublic.signIn.id)}>{returnToSignIn}</Button></div>
    </>
  );
}
