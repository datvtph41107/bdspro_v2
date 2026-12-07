import { Outlet } from 'react-router-dom';
import { providerForPage } from '../app/authentication/providerModules.ts';
import { useVerification } from '../app/authentication/verification.js';
import RuntimeBoundary from '../components/ui/RuntimeBoundary/index.js';
import { PageFeedback } from '../layouts/PageFrame/index.js';

// One route content owner across both shells. The provider key preserves a
// verification feature across its steps; the inner key resets a screen
// on account, route visit or team changes. No proof is copied into route state.
export default function RouteOutlet({ page, resetKey }: { page: string; resetKey: string }) {
    const verification = useVerification();
    const provider = providerForPage(page);
    const outlet = (
        <RuntimeBoundary key={resetKey} beforeFallback={<PageFeedback/>}>
            <Outlet/>
        </RuntimeBoundary>
    );

    if (!provider) return outlet;
    const Provider = provider.Component;
    return (
        <RuntimeBoundary key={provider.entry} beforeFallback={<PageFeedback/>}>
            <Provider startup={verification.readStartup()}>{outlet}</Provider>
        </RuntimeBoundary>
    );
}
