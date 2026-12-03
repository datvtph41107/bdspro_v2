import { Anchor } from '../../components/ui/Anchor/index.js';
import React from 'react';
import { useLocalClock } from '../../hooks/useCountdown.js';
import { useNavigation, useFeedback, useAuth, useClock } from '../../app/context.js';
import { useResources } from '../../core/i18n/index.js';
import { Button } from '../../components/ui/Button/index.js';
import { formatCopy } from '../../core/i18n/format.js';
import { localMailbox } from '../../config/runtime.js';

export default function RecoverySentRoute() {
  const { navigate } = useNavigation();
  const { busy } = useFeedback();
  const { email, recovery } = useAuth();
  const { until } = useClock();
  const { seconds } = useLocalClock(until);
  const copy = useResources().app.App;
  return (
    <div className="stack"><p>{copy.a_password_reset_email_has}<strong>{email}</strong>{copy.resetIfAccountExists}</p>{localMailbox && <Anchor href="http://localhost:8025" target="_blank" rel="noreferrer">{copy.open_mailpit}</Anchor>}<Button type="button" disabled={busy || seconds > 0} onClick={recovery.resend}>{seconds ? formatCopy(copy.resendEmailCountdown,{seconds}) : copy.resendEmail}</Button><Button type="button" variant="link" disabled={busy} onClick={() => navigate('login')}>{copy.return_to_sign_in}</Button></div>
  );
}
