import React from 'react';
import { useNavigation, useSession, useOperation } from '~/app/context.js';
import { sameRecord } from '~/core/session/session-store.js';
import PersonalWorkspaceContent from './PersonalWorkspaceContent.jsx';

export default function PersonalWorkspace() {
  const { navigate, page, pageRef } = useNavigation();
  const { selection, selectionKey, selectedRef, checkSelected } = useSession();
  const { busy, perform } = useOperation();
  return (
    <PersonalWorkspaceContent key={selectionKey} sessionId={selection.id} busy={busy} perform={perform} back={()=>navigate('workspaces')}
               isRouteCurrent={()=>pageRef.current===page&&sameRecord(selectedRef.current,selection)}
               onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}} />
  );
}
