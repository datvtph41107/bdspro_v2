import React from 'react';
import { useNavigation, useFeedback } from '../../app/context.js';
import { useResources } from '../../core/i18n/index.js';
import { Button } from '../../components/ui/Button/index.js';

export default function RegistrationVerifiedRoute() {
  const { navigate } = useNavigation();
  const { busy } = useFeedback();
  const copy = useResources().app.App;
  return (
    <div className="stack"><p role="status">{copy.emailVerified}</p><Button type="button" disabled={busy} onClick={() => { navigate('login'); }}>{copy.continue_to_sign_in}</Button></div>
  );
}
