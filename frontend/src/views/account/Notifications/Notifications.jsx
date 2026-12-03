import React from 'react';
import { useSession, useOperation } from '~/app/context.js';
import { useAccountScope } from '~/hooks/useAccountScope.js';
import NotificationsContent from './NotificationsContent.jsx';

export default function Notifications() {
    const { selectionKey } = useSession();
    const { busy, perform } = useOperation();
    const scope = useAccountScope();

    return (
        <NotificationsContent
            key={selectionKey}
            sessionId={scope.record.id}
            scopeKey={scope.key}
            busy={busy}
            perform={perform}
            isRouteCurrent={scope.current}
            onInvalidSession={scope.onInvalidSession}
        />
    );
}
