import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { baseApi } from './api/baseApi.ts';
import sessionReducer, { initialSession, selectSession } from './slices/session.slice.js';
import { records } from '../core/session/session-store.js';
import authenticationReducer, { initialAuthentication } from './slices/authentication.slice.js';
import operationReducer, { initialOperation } from './slices/operation.slice.js';
import navigationReducer, { initialNavigation } from './slices/navigation.slice.js';

// A session-aware application has one store per mount. Public profile
// startup remains separate. No Redux persistence or credential storage.
export function createStore({ record, email = '', staySignedIn = false, notice = '', page, teamId } = {}) {
    const listener = createListenerMiddleware();
    listener.startListening({
        actionCreator: selectSession,
        effect: (_action, { dispatch }) => dispatch(baseApi.util.resetApiState()),
    });
    return configureStore({
        reducer: {
            session: sessionReducer,
            authentication: authenticationReducer,
            operation: operationReducer,
            navigation: navigationReducer,
            [baseApi.reducerPath]: baseApi.reducer,
        },
        preloadedState: {
            session: initialSession(record, records()),
            authentication: initialAuthentication(email, staySignedIn),
            operation: initialOperation(notice),
            navigation: initialNavigation(page, teamId),
        },
        middleware: getDefaultMiddleware => getDefaultMiddleware()
            .prepend(listener.middleware)
            .concat(baseApi.middleware),
        devTools: false,
    });
}
