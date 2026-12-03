import React from 'react';
import { useNavigation, useSession, useFeedback } from '../../app/context.js';
import { sameRecord } from '../../core/session/session-store.js';
import PersonalWorkspace from '../../views/workspaces/PersonalWorkspace/index.js';

export default function PersonalWorkspaceRoute() {
  const { navigate, page, pageRef } = useNavigation();
  const { selection, selectionKey, selectedRef, checkSelected } = useSession();
  const { busy, perform } = useFeedback();
  return (
    <PersonalWorkspace key={selectionKey} sessionId={selection.id} busy={busy} perform={perform} back={()=>navigate('workspaces')}
               isRouteCurrent={()=>pageRef.current===page&&sameRecord(selectedRef.current,selection)}
               onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}} />
  );
}
