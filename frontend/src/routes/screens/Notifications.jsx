import React from 'react';
import { useSession, useFeedback } from '../../app/context.js';
import { sameRecord } from '../../core/session/session-store.js';
import Notifications from '../../views/account/Notifications/index.js';

export default function NotificationsRoute() {
  const { selection, selectionKey, selectedRef, checkSelected } = useSession();
  const { busy, perform } = useFeedback();
  return (
    <Notifications key={selectionKey} sessionId={selection.id} busy={busy} perform={perform}
               onInvalidSession={()=>{if(sameRecord(selectedRef.current,selection))void checkSelected(selection,true)}}/>
  );
}
