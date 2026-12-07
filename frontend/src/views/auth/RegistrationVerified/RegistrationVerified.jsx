import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { useAppSelector } from '~/redux/hooks.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback } from '~/layouts/PageFrame';
import { routePublic } from '~/config/routes.config.ts';
import React, { useEffect, useRef } from 'react';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';

export default function RegistrationVerified() {
  const content = useRef(null);
  useEffect(() => { content.current?.focus({ preventScroll: true }); }, []);
  const { navigate } = useNavigationActions();
  const busy = useAppSelector(selectBusy);
  const copy = useResources($ => $.auth.RegistrationVerified);
  return (
    <div ref={content} tabIndex={-1} data-registration-stage="verified">
      <PageHeading title={copy.title} subtitle={copy.subtitle} resourceKey="auth.RegistrationVerified"/><PageFeedback/>
      <div className="stack"><p role="status">{copy.emailVerified}</p><Button type="button" disabled={busy} onClick={() => { navigate(routePublic.signIn.id); }}>{copy.continue_to_sign_in}</Button></div>
    </div>
  );
}
