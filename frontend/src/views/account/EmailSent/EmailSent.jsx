import { routePrivate } from '~/config/routes.config.js';
import React from 'react';
import { useLocalClock } from '~/hooks/useCountdown.js';
import { useNavigation, useSession, useSessionActions, useOperation, useAccount, useClock, useFlowControl } from '~/app/context.js';
import { formatCopy, useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';

export default function EmailSent() {
  const { navigate } = useNavigation();
  const { selectedRef, user } = useSession();
  const { choose } = useSessionActions();
  const { busy } = useOperation();
  const { newEmail, setNewEmail } = useAccount();
  const { clearProof } = useFlowControl();
  const { until } = useClock();
  const { seconds } = useLocalClock(until);
  const copy = useResources('app', 'App');
  return (
    <div className="stack"><p>{copy.we_sent_a_verification_link}<strong>{newEmail}</strong>{copy.it_expires_within_10_minutes}</p><p>{copy.your_current_email_remains_unchanged}</p><Button type="button" disabled={busy || seconds>0} onClick={() => { const address = newEmail; if (!selectedRef.current) { choose(null, 'continue'); clearProof(); } else { navigate(user?.hasPassword ? 'change-email' : 'change-email-mailbox'); setNewEmail(address); } }}>{seconds>0 ? formatCopy(copy.requestLinkCountdown,{seconds}) : copy.requestNewLink}</Button><Button type="button" variant="link" disabled={busy} onClick={() => selectedRef.current ? navigate(routePrivate.account.id) : choose(null, 'continue')}>{copy.return_to_account}</Button></div>
  );
}
