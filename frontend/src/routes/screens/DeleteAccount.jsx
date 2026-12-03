import React from 'react';
import { useSensitiveAction } from '../useSensitiveAction.jsx';
import { useNavigation, useSession, useFeedback, useAuth, useAccount } from '../../app/context.js';
import DeleteAccount from '../../views/account/DeleteAccount/index.js';

export default function DeleteAccountRoute() {
  const { navigate, backToAccount } = useNavigation();
  const { selectionKey, user } = useSession();
  const { busy } = useFeedback();
  const { setEmail } = useAuth();
  const { deleteAccount } = useAccount();
  const stepUp = useSensitiveAction();
  return (
    <DeleteAccount key={selectionKey} user={user} busy={busy}
               deleteAccount={input => deleteAccount(input, stepUp.proof)} back={backToAccount} forgot={()=>{navigate('forgot');setEmail(user?.email||'')}}
               workspaces={()=>navigate('workspaces')} stepUp={stepUp.fields} stepUpDisabled={stepUp.disabled}/>
  );
}
