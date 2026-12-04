import { configureStore } from '@reduxjs/toolkit';
import sessionReducer, { initialSession } from './slices/session.slice.js';
import { records } from '../core/session/session-store.js';
import authenticationReducer, { initialAuthentication } from './slices/authentication.slice.js';
import operationReducer, { initialOperation } from './slices/operation.slice.js';
import navigationReducer, { initialNavigation } from './slices/navigation.slice.js';

// A session-aware application has one store per mount. Public profile
// startup remains separate. No Redux persistence or credential storage.
export function createStore({ record, email = '', staySignedIn = false, notice = '', page, teamId } = {}) {
    return configureStore({
        reducer: {
            session: sessionReducer,
            authentication: authenticationReducer,
            operation: operationReducer,
            navigation: navigationReducer,
        },
        preloadedState: {
            session: initialSession(record, records()),
            authentication: initialAuthentication(email, staySignedIn),
            operation: initialOperation(notice),
            navigation: initialNavigation(page, teamId),
        },
        devTools: false,
    });
}
