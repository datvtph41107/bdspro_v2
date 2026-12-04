import { routePublic } from '~/config/routes.config.js';
import React from 'react';
import { useNavigation, useOperation } from '~/app/context.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';

export default function ReturnToSignIn() {
  const { navigate } = useNavigation();
  const { busy } = useOperation();
  const copy = useResources('app', 'App');
  return (
    <div className="stack"><Button type="button" disabled={busy} onClick={() => navigate(routePublic.signIn.id)}>{copy.return_to_sign_in}</Button></div>
  );
}
