import React from 'react';
import { useSensitiveAction } from '../useSensitiveAction.jsx';
import { useNavigation, useSession, useFeedback, useAuth, useAccount } from '../../app/context.js';
import ChangePassword from '../../views/account/ChangePassword/index.js';

export default function ChangePasswordRoute() {
  const { navigate, backToAccount } = useNavigation();
  const { selectionKey, user } = useSession();
  const { busy } = useFeedback();
  const { setEmail } = useAuth();
  const { changePassword } = useAccount();
  const stepUp = useSensitiveAction();
  return (
    <ChangePassword key={selectionKey} user={user} busy={busy}
               changePassword={input => changePassword(input, stepUp.proof)} back={backToAccount} forgot={()=>{navigate('forgot');setEmail(user?.email||'')}}
               stepUp={stepUp.fields} stepUpDisabled={stepUp.disabled}/>
  );
}
