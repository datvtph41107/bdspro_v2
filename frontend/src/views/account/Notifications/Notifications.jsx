import React from 'react';
import { useNavigation, useSession, useFeedback } from '~/app/context.js';
import { sameRecord } from '~/core/session/session-store.js';
import NotificationsContent from './NotificationsContent.jsx';

export default function Notifications() {
  const { page, pageRef } = useNavigation();
  const { selection, selectionKey, selectedRef, checkSelected } = useSession();
  const { busy, perform } = useFeedback();
  return (
    <NotificationsContent key={selectionKey} sessionId={selection.id} busy={busy} perform={perform}
               isRouteCurrent={()=>pageRef.current===page&&sameRecord(selectedRef.current,selection)}
               onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}}/>
  );
}
