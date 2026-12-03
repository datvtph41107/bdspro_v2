import React from 'react';
import { useLocalClock } from '../../hooks/useCountdown.js';
import { useNavigation, useSession, useFeedback, useAccount, useClock } from '../../app/context.js';
import { useResources } from '../../core/i18n/index.js';
import { Button } from '../../components/ui/Button/index.js';
import { formatCopy } from '../../core/i18n/format.js';

export default function EmailSentRoute() {
  const { navigate } = useNavigation();
  const { selectedRef, user, choose } = useSession();
  const { busy } = useFeedback();
  const { newEmail, setNewEmail, clearProof } = useAccount();
  const { until } = useClock();
  const { seconds } = useLocalClock(until);
  const copy = useResources().app.App;
  return (
    <div className="stack"><p>{copy.we_sent_a_verification_link}<strong>{newEmail}</strong>{copy.it_expires_within_10_minutes}</p><p>{copy.your_current_email_remains_unchanged}</p><Button type="button" disabled={busy || seconds>0} onClick={() => { const address = newEmail; if (!selectedRef.current) { choose(null, 'continue'); clearProof(); } else { navigate(user?.hasPassword ? 'change-email' : 'change-email-mailbox'); setNewEmail(address); } }}>{seconds>0 ? formatCopy(copy.requestLinkCountdown,{seconds}) : copy.requestNewLink}</Button><Button type="button" variant="link" disabled={busy} onClick={() => selectedRef.current ? navigate('account') : choose(null, 'continue')}>{copy.return_to_account}</Button></div>
  );
}
