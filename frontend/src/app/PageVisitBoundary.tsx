import type { ReactNode } from 'react';

import { useAppSelector } from '~/redux/hooks.ts';
import { selectNavigation, selectViewPage } from '~/redux/slices/navigation.slice.ts';
import { selectSelectedSession } from '~/redux/slices/session.slice.ts';
import { sessionKey } from '~/core/session/sessionStorage.ts';
import RuntimeBoundary from '~/components/ui/RuntimeBoundary/index.js';
import { PageFeedback } from '~/layouts/PageFrame/index.js';

import { providerForPage } from './authentication/providerModules.ts';
import { useVerification } from './authentication/verification.ts';

// Keep feature providers and visit resets inside the persistent layout.
// Layouts render the native Outlet; neither layout owns proof lifecycle.
export default function PageVisitBoundary({ children }: { children: ReactNode }) {
    const page = useAppSelector(selectViewPage);
    const { teamId, workspaceId, revision } = useAppSelector(selectNavigation);
    const selectionKey = useAppSelector(state => sessionKey(selectSelectedSession(state)));
    const verification = useVerification();
    const provider = providerForPage(page);
    const resetKey = JSON.stringify([page, teamId, workspaceId, selectionKey, revision]);

    const content = (
        <RuntimeBoundary key={resetKey} beforeFallback={<PageFeedback />}>
            {children}
        </RuntimeBoundary>
    );

    if (!provider) return content;

    const Provider = provider.Component;
    return (
        <RuntimeBoundary key={provider.entry} beforeFallback={<PageFeedback />}>
            <Provider startup={verification.readStartup()}>{content}</Provider>
        </RuntimeBoundary>
    );
}
