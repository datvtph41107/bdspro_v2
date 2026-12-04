import { useMemo } from 'react';
import { useSelector, useStore } from 'react-redux';
import { sessionKey } from '../core/session/session-store.js';
import { selectSelectedSession, selectProfile, selectSessionCandidates } from './slices/session.slice.js';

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

export function useSessionCandidates(page, revision) {
    return useSelector(state => selectSessionCandidates(state, page, revision));
}
