import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate, routePublic } from '~/config/routes.config.js';
import React from 'react';
import { useSession, useAuth, useAccount } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { useAccountScope } from '~/hooks/useAccountScope.js';
import AccountSettingsContent from './AccountSettingsContent.jsx';

export default function AccountSettings() {
  const heading = usePageCopy();
  const { navigate } = useNavigation();
  const { selection, selectionKey, user } = useSession();
  const { addAccount } = useSessionActions();
  const { busy, perform } = useOperation();
  const scope = useAccountScope();
  const { setEmail } = useAuth();
  const { setNewEmail } = useAccount();
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <AccountSettingsContent key={selectionKey+':'+user.email} user={user} sessionId={selection.id} scopeKey={scope.key} isRouteCurrent={scope.current} busy={busy}
              changeEmail={address=>{navigate(user.hasPassword?routePrivate.changeEmail.id:routePrivate.changeEmailMailbox.id);if(user.hasPassword)setNewEmail(address)}}
              changePassword={()=>{if(user.hasPassword)navigate(routePrivate.changePassword.id);else{navigate(routePublic.forgotPassword.id);setEmail(user.email)}}}
              securitySettings={()=>{navigate(routePrivate.mfaSettings.id)}}
              perform={perform} signInAgain={()=>{const address=selection.user.email;addAccount();setEmail(address)}} deleteAccount={()=>navigate(routePrivate.deleteAccount.id)} viewTeams={()=>navigate(routePrivate.workspaces.id)}
              onInvalidSession={scope.onInvalidSession} />
    </>
  );
}
