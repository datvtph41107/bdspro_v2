import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import { routePrivate } from '~/config/routes.config.js';
import React from 'react';
import { useNavigation } from '~/routes/context.js';
import { useOperation } from '~/app/context.js';
import { useAccountScope } from '~/hooks/useAccountScope.js';
import PersonalWorkspaceContent from './PersonalWorkspaceContent.jsx';

export default function PersonalWorkspace() {
  const heading = usePageCopy();
  const { navigate } = useNavigation();
  const scope = useAccountScope();
  const { busy, perform } = useOperation();
  return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <PersonalWorkspaceContent key={scope.key} sessionId={scope.record.id} busy={busy} perform={perform} back={()=>navigate(routePrivate.workspaces.id)}
               isRouteCurrent={scope.current} onInvalidSession={scope.onInvalidSession} />
    </>
  );
}
