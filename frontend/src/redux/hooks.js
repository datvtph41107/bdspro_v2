import { useCallback, useMemo } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { bindActionCreators } from '@reduxjs/toolkit';
import { setNotice, setFailure, setFieldIssue, clearFieldError, clearFeedback, selectNotice, selectFailure, selectServerErrors } from './slices/operation.slice.js';
import {
    setEmail, setStaySignedIn, setNewEmail, startCooldown, clearCountdown,
    selectEmail, selectStaySignedIn, selectNewEmail, selectCooldown,
} from './slices/authentication.slice.js';
import { sessionKey } from '../core/session/session-store.js';
import { selectNavigation } from './slices/navigation.slice.js';
import { selectSelectedSession, selectProfile, selectSessionCandidates, selectConnection, selectExpired } from './slices/session.slice.js';

export function useSession() {
    const store = useStore();
    const selection = useSelector(selectSelectedSession);
    const profile = useSelector(selectProfile);
    // Async callbacks need immediate reads, not a second mutable identity.
    const selectedRef = useMemo(() => ({
        get current() { return selectSelectedSession(store.getState()); },
    }), [store]);
    return useMemo(() => ({
        selection,
        selectionKey: sessionKey(selection),
        selectedRef,
        profile,
        user: profile?.user ?? null,
        session: selection?.id || '',
    }), [selection, selectedRef, profile]);
}

export function useSessionCandidates() {
    return useSelector(state => {
        const { page, revision } = selectNavigation(state);
        return selectSessionCandidates(state, page, revision);
    });
}

export function useAuth() {
    const dispatch = useDispatch();
    const email = useSelector(selectEmail);
    const staySignedIn = useSelector(selectStaySignedIn);
    const updateEmail = useCallback(value => dispatch(setEmail(value)), [dispatch]);
    const updateStaySignedIn = useCallback(value => dispatch(setStaySignedIn(value)), [dispatch]);
    return { email, staySignedIn, setEmail: updateEmail, setStaySignedIn: updateStaySignedIn };
}

export function useAccount() {
    const dispatch = useDispatch();
    const newEmail = useSelector(selectNewEmail);
    const updateNewEmail = useCallback(value => dispatch(setNewEmail(value)), [dispatch]);
    return { newEmail, setNewEmail: updateNewEmail };
}

export function useClock() {
    const dispatch = useDispatch();
    const until = useSelector(selectCooldown);
    const actions = useMemo(() => bindActionCreators({ cooldown: startCooldown, clearCountdown }, dispatch), [dispatch]);
    return { until, ...actions };
}

export function useFeedbackActions() {
    const dispatch = useDispatch();
    return useMemo(() => bindActionCreators({
        setNotice, setFailure, setFieldIssue, clearFieldError, clearFeedback,
    }, dispatch), [dispatch]);
}

export function useFeedback() {
    const { setNotice, setFailure, clearFieldError } = useFeedbackActions();
    const notice = useSelector(selectNotice);
    const failure = useSelector(selectFailure);
    const connection = useSelector(selectConnection);
    const expired = useSelector(selectExpired);
    const serverErrors = useSelector(state => {
        const { page, revision } = selectNavigation(state);
        return selectServerErrors(state, page, revision);
    });
    return { notice, failure, connection, expired, setNotice, setFailure, clearFieldError, serverErrors };
}
