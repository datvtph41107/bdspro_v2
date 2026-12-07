import { createRoot } from 'react-dom/client';
import './styles/index.css';
import RuntimeBoundary from './components/ui/RuntimeBoundary/index.js';
import LoadingIndicator from './components/ui/LoadingIndicator/index.js';
import { consumeAuthProofs } from './core/security/authLinks.ts';
import { lazyFeature } from './app/lazyFeature.ts';
import { matchPublicRoute } from './routes/publicEntry.ts';
import { initializePreferences } from './core/preferences/index.js';
import { initializeLanguage, getSnapshot } from './core/i18n/index.js';

const application = lazyFeature(() => import('./App.tsx'));

const container = document.getElementById('root');
if (!container) throw new Error('missing_application_root');
const root = createRoot(container);

async function start() {
    const publicRoute = matchPublicRoute(location.pathname);
    // Consume credentials before any asynchronous app/module/resource load.
    const proofs = publicRoute ? null : consumeAuthProofs();
    initializePreferences();
    root.render(<LoadingIndicator variant="screen" />);

    const entry = publicRoute?.route ?? application;
    void entry.load().catch(() => {});
    const language = initializeLanguage();

    if (publicRoute) {
        await language;
        const PublicProfile = publicRoute.route.Component;
        root.render(
            <RuntimeBoundary fallback={<LoadingIndicator variant="screen" />}>
                <PublicProfile {...publicRoute.params} />
            </RuntimeBoundary>,
        );
        return;
    }

    if (!proofs) throw new Error('missing_startup_proofs');
    const [{ bootstrap }, { prepareInitialRoute }] = await Promise.all([
        import('./app/bootstrap.ts'),
        import('./routes/routeModules.ts'),
    ]);
    const runtime = await bootstrap(proofs);
    prepareInitialRoute(runtime.initialPage);
    await language;
    const App = application.Component;
    root.render(
        <RuntimeBoundary fallback={<LoadingIndicator variant="screen" />}>
            <App runtime={runtime} />
        </RuntimeBoundary>,
    );
}

void start().catch(() => {
    // Fail closed. Never display exception text or callback credentials.
    root.render(<main role="alert" className="error">{getSnapshot().resources.errors.startup_failed}</main>);
});
