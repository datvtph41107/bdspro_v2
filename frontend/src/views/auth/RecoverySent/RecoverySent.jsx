import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { useAppSelector } from '~/redux/hooks.ts';
import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback } from '~/layouts/PageFrame';
import { routePublic } from '~/config/routes.config.ts';
import { Anchor } from '~/components/ui/Anchor/index.js';
import React, { useEffect, useRef } from 'react';
import { useLocalClock } from '~/hooks/useCountdown.js';
import { selectCooldown } from '~/redux/slices/authentication.slice.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { usePasswordReset } from '~/app/authentication/context.js';
import { formatCopy, useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import { localMailbox, localMailboxURL } from '~/config/runtime.config.ts';

export default function RecoverySent({ email }) {
  const content = useRef(null);
  useEffect(() => { content.current?.focus({ preventScroll: true }); }, []);
  const { navigate } = useNavigationActions();
  const busy = useAppSelector(selectBusy);
  const recovery = usePasswordReset();
  const until = useAppSelector(selectCooldown);
  const { seconds } = useLocalClock(until);
  const copy = useResources($ => $.auth.RecoverySent);
  const appCopy = useResources($ => $.app.App);
  return (
    <>
      <PageHeading title={copy.title} resourceKey="auth.RecoverySent"/><PageFeedback/>
      <div ref={content} tabIndex={-1} className="stack">
        <p>{copy.a_password_reset_email_has}<strong>{email}</strong>{copy.resetIfAccountExists}</p>
        <p>{copy.deliveryHelp}</p>
        {localMailbox && <Anchor href={localMailboxURL} target="_blank" rel="noreferrer">{appCopy.open_mailpit}</Anchor>}
        <Button type="button" disabled={busy || seconds > 0} onClick={recovery.resend}>{seconds ? formatCopy(copy.resendEmailCountdown,{seconds}) : copy.resendEmail}</Button>
        <Button type="button" variant="link" disabled={busy} onClick={() => navigate(routePublic.forgotPassword.id, { restart: true, replace: true })}>{copy.changeAddress}</Button>
        <Button type="button" variant="link" disabled={busy} onClick={() => navigate(routePublic.signIn.id)}>{appCopy.return_to_sign_in}</Button>
      </div>
    </>
  );
}
