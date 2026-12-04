import { configureStore } from '@reduxjs/toolkit';
import sessionReducer, { initialSession } from './slices/session.slice.js';
import { records } from '../core/session/session-store.js';
import authenticationReducer, { initialAuthentication } from './slices/authentication.slice.js';
import operationReducer, { initialOperation } from './slices/operation.slice.js';

// A session-aware application has one store per mount. Public profile
// startup remains separate. No Redux persistence or credential storage.
export function createStore(initialRecord, initialEmail = '', staySignedIn = false, notice = '') {
    return configureStore({
        reducer: {
            session: sessionReducer,
            authentication: authenticationReducer,
            operation: operationReducer,
        },
        preloadedState: {
            session: initialSession(initialRecord, records()),
            authentication: initialAuthentication(initialEmail, staySignedIn),
            operation: initialOperation(notice),
        },
        devTools: false,
    });
}
