import React from 'react';
import { useNavigation, useSession, useFeedback } from '../../app/context.js';
import { sameRecord } from '../../core/session/session-store.js';
import Notifications from '../../views/account/Notifications/index.js';

export default function NotificationsRoute() {
  const { page, pageRef } = useNavigation();
  const { selection, selectionKey, selectedRef, checkSelected } = useSession();
  const { busy, perform } = useFeedback();
  return (
    <Notifications key={selectionKey} sessionId={selection.id} busy={busy} perform={perform}
               isRouteCurrent={()=>pageRef.current===page&&sameRecord(selectedRef.current,selection)}
               onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}}/>
  );
}
