import { configureStore } from '@reduxjs/toolkit';
import sessionReducer, { initialSession } from './slices/session.slice.js';
import { records } from '../core/session/session-store.js';
import authenticationReducer, { initialAuthentication } from './slices/authentication.slice.js';

// A session-aware application has one store per mount. Public profile
// startup remains separate. No Redux persistence or credential storage.
export function createStore(initialRecord, initialEmail = '', staySignedIn = false) {
    return configureStore({
        reducer: {
            session: sessionReducer,
            authentication: authenticationReducer,
        },
        preloadedState: {
            session: initialSession(initialRecord, records()),
            authentication: initialAuthentication(initialEmail, staySignedIn),
        },
        devTools: false,
    });
}
