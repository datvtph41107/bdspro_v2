import React from 'react';
import { useNavigation, useOperation } from '~/app/context.js';
import { useAccountScope } from '~/hooks/useAccountScope.js';
import PersonalWorkspaceContent from './PersonalWorkspaceContent.jsx';

export default function PersonalWorkspace() {
  const { navigate } = useNavigation();
  const scope = useAccountScope();
  const { busy, perform } = useOperation();
  return (
    <PersonalWorkspaceContent key={scope.key} sessionId={scope.record.id} busy={busy} perform={perform} back={()=>navigate('workspaces')}
               isRouteCurrent={scope.current} onInvalidSession={scope.onInvalidSession} />
  );
}
