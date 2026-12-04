import PageHeading from '~/components/ui/PageHeading';
import { PageFeedback, usePageCopy } from '~/layouts/PageFrame';
import React from 'react';
import { useSession } from '~/redux/hooks.js';
import { useOperation } from '~/app/context.js';
import { useAccountScope } from '~/hooks/useAccountScope.js';
import NotificationsContent from './NotificationsContent.jsx';

export default function Notifications() {
  const heading = usePageCopy();
    const { selectionKey } = useSession();
    const { busy, perform } = useOperation();
    const scope = useAccountScope();

    return (
    <>
      <PageHeading {...heading}/>
      <PageFeedback/>
      <NotificationsContent
            key={selectionKey}
            sessionId={scope.record.id}
            scopeKey={scope.key}
            busy={busy}
            perform={perform}
            isRouteCurrent={scope.current}
            onInvalidSession={scope.onInvalidSession}
        />
    </>
  );
}
