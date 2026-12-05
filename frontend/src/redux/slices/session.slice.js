import { createSelector, createSlice } from '@reduxjs/toolkit';
import { sessionMetadata, sameRecord, matchesProfile } from '../../core/session/session-store.js';
import { routePublic } from '../../config/routes.config.js';

// Explicit projection of the decoded profile contract. Unknown fields and
// credential/proof values must not be dispatched into Redux.
function profileData({ user, occupation, onboardingCompleted, details, session }) {
    return {
        user: {
            id: user.id,
            email: user.email,
            displayName: user.displayName,
            ...(user.username === undefined ? {} : { username: user.username }),
            emailVerified: user.emailVerified,
            hasPassword: user.hasPassword,
        },
        occupation,
        onboardingCompleted,
        details: {
            isPublic: details.isPublic,
            bio: details.bio,
            website: details.website,
            twitterUsername: details.twitterUsername,
            githubUsername: details.githubUsername,
        },
        session: {
            id: session.id,
            createdAt: session.createdAt,
            mode: session.mode,
            authMethod: session.authMethod,
            secondFactor: session.secondFactor,
            idleTimeoutSeconds: session.idleTimeoutSeconds,
            userAgent: session.userAgent,
            current: session.current,
            authenticatedAt: session.authenticatedAt,
            lastSeenAt: session.lastSeenAt,
            idleExpiresAt: session.idleExpiresAt,
            expiresAt: session.expiresAt,
        },
    };
}

function candidateRecords(records) {
    return records.map(sessionMetadata).filter(Boolean);
}

export function initialSession(record = null, candidates = []) {
    return {
        selection: sessionMetadata(record),
        profile: null,
        restoreRevision: 0,
        confirmedRevision: null,
        available: candidateRecords(candidates),
        candidateCheck: null,
        connection: 'online',
        expired: null,
    };
}

const slice = createSlice({
    name: 'session',
    initialState: initialSession(),
    reducers: {
        selectSession: {
            prepare: record => ({ payload: sessionMetadata(record) }),
            reducer(state, { payload }) {
                state.selection = payload;
                state.profile = null;
                state.restoreRevision++;
                state.confirmedRevision = null;
                state.candidateCheck = null;
                state.connection = 'online';
            },
        },
        retryProfile(state) {
            if (state.selection) state.restoreRevision++;
        },
        receiveCandidates: {
            prepare: records => ({ payload: candidateRecords(records) }),
            reducer(state, { payload }) {
                const previous = state.available;
                if (previous.length !== payload.length || previous.some((record, index) =>
                    !sameRecord(record, payload[index]) ||
                    record.user.email !== payload[index].user.email ||
                    record.user.displayName !== payload[index].user.displayName)) {
                    state.available = payload;
                }
            },
        },
        receiveCandidateCheck: {
            prepare: (page, routeRevision, results) => ({
                payload: {
                    page,
                    routeRevision,
                    results: results.map(({ record, kind }) => ({
                        record: sessionMetadata(record), kind,
                    })).filter(item => item.record && ['valid', 'invalid', 'unavailable'].includes(item.kind)),
                },
            }),
            reducer(state, { payload }) {
                const previous = state.candidateCheck;
                if (!previous || previous.page !== payload.page ||
                    previous.routeRevision !== payload.routeRevision ||
                    previous.results.length !== payload.results.length ||
                    previous.results.some((item, index) =>
                        !sameRecord(item.record, payload.results[index].record) ||
                        item.kind !== payload.results[index].kind)) {
                    state.candidateCheck = payload;
                }
            },
        },
        setExpired: {
            prepare: expired => ({ payload: expired ? {
                user: { id: expired.user.id, email: expired.user.email, displayName: expired.user.displayName },
                reason: expired.reason,
            } : null }),
            reducer(state, { payload }) {
                state.expired = payload;
            },
        },
        setConnection(state, { payload }) {
            state.connection = payload;
        },
        receiveProfile: {
            prepare: (record, profile) => ({
                payload: { selection: sessionMetadata(record), profile: profileData(profile) },
            }),
            reducer(state, { payload }) {
                state.selection = payload.selection;
                state.profile = payload.profile;
                state.confirmedRevision = state.restoreRevision;
            },
        },
    },
});

export const {
    selectSession, retryProfile, receiveProfile, receiveCandidates, receiveCandidateCheck, setConnection, setExpired,
} = slice.actions;
export const selectSelectedSession = state => state.session.selection;
export const selectProfile = state => state.session.profile;
export const selectRestoreRevision = state => state.session.restoreRevision;
export const selectSessionConfirmed = state => {
    const { selection, profile, restoreRevision, confirmedRevision } = state.session;
    return restoreRevision === confirmedRevision && matchesProfile(selection, profile);
};
export const selectConnection = state => state.session.connection;
export const selectExpired = state => state.session.expired;
export const selectHasSessionCandidates = state => state.session.available.length > 0;

// Results belong to the exact chooser visit, not simply a matching URL.
export const selectSessionCandidates = createSelector(
    [
        state => state.session.available,
        state => state.session.candidateCheck,
        state => state.navigation.page,
        state => state.navigation.revision,
    ],
    (available, candidateCheck, page, revision) => {
        const inspected = candidateCheck?.page === page && candidateCheck.routeRevision === revision
            ? candidateCheck.results : [];
        const verifiedCandidates = available.filter(record =>
            inspected.some(item => item.kind === 'valid' && sameRecord(item.record, record)));
        return {
            available,
            verifiedCandidates,
            candidateUnavailable: available.some(record =>
                inspected.some(item => item.kind === 'unavailable' && sameRecord(item.record, record))),
            candidatesPending: available.some(record =>
                !inspected.some(item => sameRecord(item.record, record))),
            chooserWaiting: page === routePublic.continueAccount.id && !verifiedCandidates.length,
        };
    },
);
export default slice.reducer;
