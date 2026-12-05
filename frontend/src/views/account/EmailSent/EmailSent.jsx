import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate, routePublic } from '~/config/routes.config.ts';
import React from 'react';
import { useLocalClock } from '~/hooks/useCountdown.js';
import { useSession, useAccount } from '~/redux/hooks.ts';
import { useSelector } from 'react-redux';
import { selectCooldown } from '~/redux/slices/authentication.slice.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { useSessionActions, useOperation } from '~/app/context.js';
import { formatCopy, useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';

export default function EmailSent() {
  const heading = usePageCopy();
  const { navigate } = useNavigationActions();
  const { selectedRef, user } = useSession();
  const { choose } = useSessionActions();
  const { busy } = useOperation();
  const { newEmail, setNewEmail } = useAccount();
  const until = useSelector(selectCooldown);
  const { seconds } = useLocalClock(until);
  const copy = useResources($ => $.account.EmailVerification);
  const appCopy = useResources($ => $.app.App);
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <div className="stack"><p>{copy.we_sent_a_verification_link}<strong>{newEmail}</strong>{copy.it_expires_within_10_minutes}</p><p>{copy.your_current_email_remains_unchanged}</p><Button type="button" disabled={busy || seconds>0} onClick={() => { const address = newEmail; if (!selectedRef.current) { choose(null, routePublic.continueAccount.id); } else { navigate(user?.hasPassword ? routePrivate.changeEmail.id : routePrivate.changeEmailMailbox.id); setNewEmail(address); } }}>{seconds>0 ? formatCopy(copy.requestLinkCountdown,{seconds}) : copy.requestNewLink}</Button><Button type="button" variant="link" disabled={busy} onClick={() => selectedRef.current ? navigate(routePrivate.account.id) : choose(null, routePublic.continueAccount.id)}>{appCopy.return_to_account}</Button></div>
    </>
  );
}
