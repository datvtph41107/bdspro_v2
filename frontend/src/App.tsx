import React, { useState } from 'react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { createStore } from './redux/store.ts';
import AppRoutes from './routes/index.ts';
import ApplicationProvider from './app/ApplicationProvider.jsx';
import type { AppRuntime } from './app/bootstrap.ts';
import type { MessageValue } from './core/i18n/message.js';
import { message, errorMessage } from './core/i18n/index.js';

function startupNotice(runtime: AppRuntime): MessageValue {
    if (runtime.initialCallbackError) return errorMessage(runtime.initialCallbackError);
    if (runtime.initialCallbackIntent === 'link' && !runtime.initialRecord) {
        return message('app.App.linkingSessionMissing');
    }
    return runtime.legacyDiscarded ? message('app.App.storageUpgraded') : '';
}

export default function App({ runtime }: { runtime: AppRuntime }) {
    const [store] = useState(() => createStore({
        record: runtime.initialRecord,
        email: runtime.initialEmail,
        staySignedIn: runtime.initialStaySignedIn,
        notice: startupNotice(runtime),
        page: runtime.initialPage,
        teamId: runtime.requestedTeamId,
        workspaceId: runtime.requestedWorkspaceId,
    }));
    return (
        <Provider store={store}>
            <BrowserRouter>
                <ApplicationProvider runtime={runtime}>
                    <AppRoutes />
                </ApplicationProvider>
            </BrowserRouter>
        </Provider>
    );
}
