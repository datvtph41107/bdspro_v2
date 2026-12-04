import { configureStore } from '@reduxjs/toolkit';
import sessionReducer, { initialSession } from './slices/session.slice.js';

// A session-aware application has one store per mount. Public profile
// startup remains separate. No Redux persistence or credential storage.
export function createStore(initialRecord) {
    return configureStore({
        reducer: { session: sessionReducer },
        preloadedState: { session: initialSession(initialRecord) },
        devTools: false,
    });
}
