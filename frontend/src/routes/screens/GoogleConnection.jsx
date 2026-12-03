import React from 'react';
import { useSensitiveAction } from '../useSensitiveAction.jsx';
import { useNavigation, useSession, useFeedback, useAccount } from '../../app/context.js';
import GoogleConnection from '../../views/security/GoogleConnection/index.js';

export default function GoogleConnectionRoute() {
  const { page, backToAccount } = useNavigation();
  const { selection, selectionKey, user, session } = useSession();
  const { busy } = useFeedback();
  const { changeGoogleConnection } = useAccount();
  const stepUp = useSensitiveAction();
  return (
    <GoogleConnection key={page+':'+selectionKey} page={page} user={user} selection={selection} busy={busy} session={session} changeConnection={input => changeGoogleConnection(input, stepUp.proof)} back={backToAccount} stepUp={stepUp.fields} stepUpDisabled={stepUp.disabled}/>
  );
}
