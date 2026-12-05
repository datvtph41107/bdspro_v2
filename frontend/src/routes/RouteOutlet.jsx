import React from 'react';
import { Outlet } from 'react-router-dom';
import { providerForPage } from '../app/authentication/providers.js';
import { useVerification } from '../app/authentication/verification.js';
import RuntimeBoundary from '../components/ui/RuntimeBoundary/index.js';
import { PageFeedback } from '../layouts/PageFrame/index.js';

// One route content owner across both shells. The provider key preserves a
// verification feature across its steps; the inner key resets a screen
// on account, route visit or team changes. No proof is copied into route state.
/** @param {{page: string, resetKey: string}} props */
export default function RouteOutlet({ page, resetKey }) {
    const verification = useVerification();
    const provider = providerForPage(page);
    const Provider = provider?.Component;
    const outlet = (
        <RuntimeBoundary key={resetKey} beforeFallback={<PageFeedback/>}>
            <Outlet/>
        </RuntimeBoundary>
    );

    return Provider ? (
        <RuntimeBoundary key={provider.entry} beforeFallback={<PageFeedback/>}>
            <Provider startup={verification.readStartup()}>{outlet}</Provider>
        </RuntimeBoundary>
    ) : outlet;
}
