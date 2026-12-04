import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePublic } from '~/config/routes.config.js';
import React from 'react';
import { staleOperation } from '~/hooks/useAction.js';
import { useRouteAction } from '~/hooks/useRouteAction.js';
import { useSensitiveAction } from '~/views/security/components/StepUpFields';
import { useSession, useAuth } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import ChangePasswordContent from './ChangePasswordContent.jsx';

export default function ChangePassword() {
  const heading = usePageCopy();
  const { navigate, backToAccount } = useNavigation();
  const { selectionKey, user } = useSession();
  const { onPasswordChanged } = useSessionActions();
  const { busy } = useOperation();
  const { setEmail } = useAuth();
  const stepUp = useSensitiveAction();
  const run = useRouteAction();
  const changePassword = input => run(async ({record, current}) => {
    if (!user?.hasPassword) throw new Error('password_not_set');
    try {
      const { submitPasswordChange } = await import('~/app/actions/account-actions.js');
      if (!current()) return staleOperation;
      if (await submitPasswordChange(record, input, stepUp.proof.body(), current)) {
        await onPasswordChanged(record, current);
      } else return staleOperation;
    } finally {
      if (current()) stepUp.proof.clearCode();
    }
  });
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <ChangePasswordContent key={selectionKey} user={user} busy={busy}
               changePassword={changePassword} back={backToAccount} forgot={()=>{navigate(routePublic.forgotPassword.id);setEmail(user?.email||'')}}
               stepUp={stepUp.fields} stepUpDisabled={stepUp.disabled}/>
    </>
  );
}
