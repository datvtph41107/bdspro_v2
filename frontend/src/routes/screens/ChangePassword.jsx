import React from 'react';
import { useRouteAction } from '../useRouteAction.js';
import { useSensitiveAction } from '../useSensitiveAction.jsx';
import { useNavigation, useSession, useFeedback, useAuth } from '../../app/context.js';
import ChangePassword from '../../views/account/ChangePassword/index.js';

export default function ChangePasswordRoute() {
  const { navigate, backToAccount } = useNavigation();
  const { selectionKey, user, onPasswordChanged } = useSession();
  const { busy } = useFeedback();
  const { setEmail } = useAuth();
  const stepUp = useSensitiveAction();
  const run = useRouteAction();
  const changePassword = input => run(async ({record, current}) => {
    if (!user?.hasPassword) throw new Error('password_not_set');
    try {
      const { submitPasswordChange } = await import('../../app/actions/account-actions.js');
      if (!current()) return;
      if (await submitPasswordChange(record, input, stepUp.proof.body(), current)) {
        await onPasswordChanged(record, current);
      }
    } finally {
      if (current()) stepUp.proof.clearCode();
    }
  });
  return (
    <ChangePassword key={selectionKey} user={user} busy={busy}
               changePassword={changePassword} back={backToAccount} forgot={()=>{navigate('forgot');setEmail(user?.email||'')}}
               stepUp={stepUp.fields} stepUpDisabled={stepUp.disabled}/>
  );
}
