import { combineReducers, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { baseApi } from './api/baseApi.ts';
import sessionReducer, { initialSession, selectSession, retryProfile } from './slices/session.slice.ts';
import { records } from '../core/session/sessionStorage.ts';
import type { SessionRecord } from '../core/session/sessionStorage.ts';
import type { MessageValue } from '../core/i18n/message.js';
import authenticationReducer, { initialAuthentication } from './slices/authentication.slice.ts';
import operationReducer, { initialOperation } from './slices/operation.slice.ts';
import navigationReducer, { initialNavigation } from './slices/navigation.slice.ts';
import workspaceReducer from './slices/workspace.slice.ts';

const reducer = combineReducers({
    session: sessionReducer,
    authentication: authenticationReducer,
    operation: operationReducer,
    navigation: navigationReducer,
    workspace: workspaceReducer,
    [baseApi.reducerPath]: baseApi.reducer,
});

type StoreOptions = {
    record?: SessionRecord | null;
    email?: string;
    staySignedIn?: boolean;
    notice?: MessageValue;
    page?: string;
    teamId?: string | null;
    workspaceId?: string | null;
};

// One store per application mount. No persistence of credentials or proofs.
export function createStore({ record, email = '', staySignedIn = false, notice = '', page, teamId, workspaceId }: StoreOptions = {}) {
    const listener = createListenerMiddleware<RootState>();
    listener.startListening({
        matcher: action => selectSession.match(action) || retryProfile.match(action),
        effect: (_action, { dispatch, getState, getOriginalState }) => {
            if (getState().session.restoreRevision !== getOriginalState().session.restoreRevision) {
                // Drop only the previous identity's display reads. Cache reset
                // is not a substitute for aborting the underlying fetch.
                // Commands/mutations keep their own reconciliation contract.
                for (const query of dispatch(baseApi.util.getRunningQueriesThunk())) query.abort();
                dispatch(baseApi.util.resetApiState());
            }
        },
    });
    return configureStore({
        reducer,
        preloadedState: {
            session: initialSession(record, records()),
            authentication: initialAuthentication(email, staySignedIn),
            operation: initialOperation(notice),
            navigation: initialNavigation(page, teamId, workspaceId),
        },
        middleware: getDefaultMiddleware => getDefaultMiddleware()
            .prepend(listener.middleware)
            .concat(baseApi.middleware),
        devTools: false,
    });
}

export type RootState = ReturnType<typeof reducer>;
export type AppStore = ReturnType<typeof createStore>;
export type AppDispatch = AppStore['dispatch'];
