import React, { useState } from 'react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { createStore } from './redux/store.js';
import AppRoutes from './routes/index.jsx';
import ApplicationProvider from './app/ApplicationProvider.jsx';
import { message, errorMessage } from './core/i18n/index.js';

function startupNotice(runtime) {
    if (runtime.initialCallback?.error) return errorMessage(runtime.initialCallback.error);
    if (runtime.initialCallback?.intent === 'link' && !runtime.initialRecord) {
        return message('app.App.linkingSessionMissing');
    }
    return runtime.legacyDiscarded ? message('app.App.storageUpgraded') : '';
}

export default function App({ runtime }) {
    const [store] = useState(() => createStore({
        record: runtime.initialRecord,
        email: runtime.initialRegistrationLink?.email || runtime.initialResetLink?.email || '',
        staySignedIn: runtime.initialCallback?.from === 'register',
        notice: startupNotice(runtime),
        page: runtime.initialPage,
        teamId: runtime.requestedTeamId,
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
