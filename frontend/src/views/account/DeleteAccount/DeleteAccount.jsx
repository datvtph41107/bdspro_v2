import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePublic, routePrivate } from '~/config/routes.config.js';
import React from 'react';
import { staleOperation } from '~/hooks/useAction.js';
import { useRouteAction } from '~/hooks/useRouteAction.js';
import { useSensitiveAction } from '~/views/security/components/StepUpFields';
import { useSession, useAuth } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import DeleteAccountContent from './DeleteAccountContent.jsx';

export default function DeleteAccount() {
  const heading = usePageCopy();
  const { navigate, backToAccount } = useNavigation();
  const { selectionKey, user } = useSession();
  const { onAccountDeleted } = useSessionActions();
  const { busy } = useOperation();
  const { setEmail } = useAuth();
  const stepUp = useSensitiveAction();
  const run = useRouteAction();
  const deleteAccount = input => run(async ({record, current}) => {
    if (!user?.hasPassword) throw new Error('password_not_set');
    try {
      const { submitAccountDeletion } = await import('~/app/actions/account-actions.js');
      if (!current()) return staleOperation;
      await submitAccountDeletion(record, input, stepUp.proof.body());
      await onAccountDeleted(record, current);
    } finally {
      if (current()) stepUp.proof.clearCode();
    }
  });
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <DeleteAccountContent key={selectionKey} user={user} busy={busy}
               deleteAccount={deleteAccount} back={backToAccount} forgot={()=>{navigate(routePublic.forgotPassword.id);setEmail(user?.email||'')}}
               workspaces={()=>navigate(routePrivate.workspaces.id)} stepUp={stepUp.fields} stepUpDisabled={stepUp.disabled}/>
    </>
  );
}
