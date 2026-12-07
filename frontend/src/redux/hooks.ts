import { useCallback, useMemo } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import type { AppDispatch, AppStore, RootState } from './store.ts';
import { bindActionCreators } from '@reduxjs/toolkit';
import { setNotice, setFailure, setFieldIssue, clearFieldError, clearFeedback, selectServerErrors } from './slices/operation.slice.ts';
import {
    setEmail, setStaySignedIn, setNewEmail, startCooldown, clearCountdown,
    selectEmail, selectStaySignedIn, selectNewEmail, selectCooldown,
} from './slices/authentication.slice.ts';
import { sessionKey } from '../core/session/sessionStorage.ts';
import { selectSelectedSession, selectProfile, selectSessionCandidates, selectRestoreRevision } from './slices/session.slice.ts';

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppStore = useStore.withTypes<AppStore>();

// Selection-only consumers do not subscribe to profile edits.
export function useSessionSelection() {
    const store = useAppStore();
    const selection = useAppSelector(selectSelectedSession);
    // Async callbacks need immediate reads, not a second mutable identity.
    const selectedRef = useMemo(() => ({
        get current() { return selectSelectedSession(store.getState()); },
        get restoreRevision() { return selectRestoreRevision(store.getState()); },
    }), [store]);
    return useMemo(() => ({
        selection,
        selectionKey: sessionKey(selection),
        selectedRef,
        session: selection?.id || '',
    }), [selection, selectedRef]);
}

export function useSession() {
    const identity = useSessionSelection();
    const profile = useAppSelector(selectProfile);
    return useMemo(() => ({ ...identity, profile, user: profile?.user ?? null }), [identity, profile]);
}

export function useSessionCandidates() {
    return useAppSelector(selectSessionCandidates);
}

export function useAuth() {
    const dispatch = useAppDispatch();
    const email = useAppSelector(selectEmail);
    const staySignedIn = useAppSelector(selectStaySignedIn);
    const updateEmail = useCallback((value: string) => dispatch(setEmail(value)), [dispatch]);
    const updateStaySignedIn = useCallback((value: boolean) => dispatch(setStaySignedIn(value)), [dispatch]);
    return { email, staySignedIn, setEmail: updateEmail, setStaySignedIn: updateStaySignedIn };
}

export function useAccount() {
    const dispatch = useAppDispatch();
    const newEmail = useAppSelector(selectNewEmail);
    const updateNewEmail = useCallback((value: string) => dispatch(setNewEmail(value)), [dispatch]);
    return { newEmail, setNewEmail: updateNewEmail };
}

export function useClock() {
    const dispatch = useAppDispatch();
    const until = useAppSelector(selectCooldown);
    const actions = useMemo(() => bindActionCreators({ cooldown: startCooldown, clearCountdown }, dispatch), [dispatch]);
    return { until, ...actions };
}

export function useFeedbackActions() {
    const dispatch = useAppDispatch();
    return useMemo(() => bindActionCreators({
        setNotice, setFailure, setFieldIssue, clearFieldError, clearFeedback,
    }, dispatch), [dispatch]);
}

// Form errors are scoped to the active route revision and session.
// Notice, failure and connection presentation are owned by PageFeedback.
export function useFieldErrors() {
    const store = useAppStore();
    const dispatch = useAppDispatch();
    const serverErrors = useAppSelector(selectServerErrors);
    const clear = useCallback((field: string) => {
        if (!Object.hasOwn(serverErrors, field)) return;
        const state = store.getState();
        // A prior field callback must not clear a replacement account/visit's
        // error or a newer issue published during its native change handler.
        if (selectServerErrors(state) === serverErrors) {
            dispatch(clearFieldError(field));
        }
    }, [store, dispatch, serverErrors]);
    return { serverErrors, clearFieldError: clear };
}
