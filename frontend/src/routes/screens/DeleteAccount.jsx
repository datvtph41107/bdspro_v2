import React from 'react';
import { useRouteAction } from '../useRouteAction.js';
import { useSensitiveAction } from '../useSensitiveAction.jsx';
import { useNavigation, useSession, useFeedback, useAuth } from '../../app/context.js';
import DeleteAccount from '../../views/account/DeleteAccount/index.js';

export default function DeleteAccountRoute() {
  const { navigate, backToAccount } = useNavigation();
  const { selectionKey, user, onAccountDeleted } = useSession();
  const { busy } = useFeedback();
  const { setEmail } = useAuth();
  const stepUp = useSensitiveAction();
  const run = useRouteAction();
  const deleteAccount = input => run(async ({record, current}) => {
    if (!user?.hasPassword) throw new Error('password_not_set');
    try {
      const { submitAccountDeletion } = await import('../../app/actions/account-actions.js');
      if (!current()) return;
      await submitAccountDeletion(record, input, stepUp.proof.body());
      await onAccountDeleted(record, current);
    } finally {
      if (current()) stepUp.proof.clearCode();
    }
  });
  return (
    <DeleteAccount key={selectionKey} user={user} busy={busy}
               deleteAccount={deleteAccount} back={backToAccount} forgot={()=>{navigate('forgot');setEmail(user?.email||'')}}
               workspaces={()=>navigate('workspaces')} stepUp={stepUp.fields} stepUpDisabled={stepUp.disabled}/>
  );
}
