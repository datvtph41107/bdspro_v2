import { routePublic } from '~/config/routes.config.js';
import React from 'react';
import { useNavigation, useOperation } from '~/app/context.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';

export default function RegistrationVerified() {
  const { navigate } = useNavigation();
  const { busy } = useOperation();
  const copy = useResources('app', 'App');
  return (
    <div className="stack"><p role="status">{copy.emailVerified}</p><Button type="button" disabled={busy} onClick={() => { navigate(routePublic.signIn.id); }}>{copy.continue_to_sign_in}</Button></div>
  );
}
