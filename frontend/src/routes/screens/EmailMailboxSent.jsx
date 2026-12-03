import React from 'react';
import { useNavigation, useFeedback } from '../../app/context.js';
import { useResources } from '../../core/i18n/index.js';
import { Button } from '../../components/ui/Button/index.js';

export default function EmailMailboxSentRoute() {
  const { navigate } = useNavigation();
  const { busy } = useFeedback();
  const copy = useResources().app.App;
  return (
    <div className="stack"><p>{copy.open_the_security_link_in}</p><Button type="button" variant="link" disabled={busy} onClick={() => navigate('account')}>{copy.return_to_account}</Button></div>
  );
}
