import { createSelector, createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { sessionMetadata, sameRecord, matchesProfile } from '../../core/session/sessionStorage.ts';
import type { SessionRecord } from '../../core/session/sessionStorage.ts';
import type { ConfirmedProfile } from '../../schemas/account.schema.ts';
import type { RootState } from '../store.ts';
import { routePublic } from '../../config/routes.config.ts';

type CandidateKind = 'valid' | 'invalid' | 'unavailable';
type CandidateResult = { record: SessionRecord; kind: CandidateKind };
type CandidateCheck = { page: string; routeRevision: number; results: CandidateResult[] };
type Connection = 'online' | 'unavailable';
type Expired = { user: SessionRecord['user']; reason?: string };
type SessionState = {
    selection: SessionRecord | null;
    profile: ConfirmedProfile | null;
    restoreRevision: number;
    confirmedRevision: number | null;
    available: SessionRecord[];
    candidateCheck: CandidateCheck | null;
    connection: Connection;
    expired: Expired | null;
};

// Explicit projection of the decoded profile contract. Unknown fields and
// credential/proof values must not be dispatched into Redux.
function profileData({ user, occupation, onboardingCompleted, details, session }: ConfirmedProfile): ConfirmedProfile {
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

function candidateRecords(records: readonly unknown[]): SessionRecord[] {
    return records.map(sessionMetadata).filter((record): record is SessionRecord => record !== null);
}

export function initialSession(record: unknown = null, candidates: readonly unknown[] = []): SessionState {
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
            prepare: (record: unknown) => ({ payload: sessionMetadata(record) }),
            reducer(state, { payload }: PayloadAction<SessionRecord | null>) {
                state.selection = payload;
                state.profile = null;
                state.restoreRevision++;
                state.confirmedRevision = null;
                state.candidateCheck = null;
                state.connection = 'online';
                state.expired = null;
            },
        },
        retryProfile(state) {
            if (state.selection) state.restoreRevision++;
        },
        receiveCandidates: {
            prepare: (records: readonly unknown[]) => ({ payload: candidateRecords(records) }),
            reducer(state, { payload }: PayloadAction<SessionRecord[]>) {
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
            prepare: (page: string, routeRevision: number, results: readonly { record: unknown; kind: string }[]) => {
                const inspected: CandidateResult[] = [];
                for (const { record, kind } of results) {
                    const metadata = sessionMetadata(record);
                    if (metadata && (kind === 'valid' || kind === 'invalid' || kind === 'unavailable')) {
                        inspected.push({ record: metadata, kind });
                    }
                }
                return { payload: { page, routeRevision, results: inspected } };
            },
            reducer(state, { payload }: PayloadAction<CandidateCheck>) {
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
            prepare: (expired: Expired | null) => ({ payload: expired ? {
                user: { id: expired.user.id, email: expired.user.email, displayName: expired.user.displayName },
                reason: expired.reason,
            } : null }),
            reducer(state, { payload }: PayloadAction<Expired | null>) {
                state.expired = payload;
            },
        },
        setConnection(state, { payload }: PayloadAction<Connection>) {
            state.connection = payload;
        },
        receiveProfile: {
            prepare: (record: unknown, profile: ConfirmedProfile, revision: number) => ({
                payload: { selection: sessionMetadata(record), profile: profileData(profile), revision },
            }),
            reducer(state, { payload }: PayloadAction<{ selection: SessionRecord | null; profile: ConfirmedProfile; revision: number }>) {
                // A response cannot select a different account or confirm a newer
                // restore attempt, even if the original session ID is reused.
                if (payload.revision !== state.restoreRevision ||
                    !sameRecord(state.selection, payload.selection) ||
                    !matchesProfile(state.selection, payload.profile) ||
                    !matchesProfile(payload.selection, payload.profile)) return;
                state.selection = payload.selection;
                state.profile = payload.profile;
                state.confirmedRevision = payload.revision;
            },
        },
    },
});

export const {
    selectSession, retryProfile, receiveProfile, receiveCandidates, receiveCandidateCheck, setConnection, setExpired,
} = slice.actions;
export const selectSelectedSession = (state: RootState) => state.session.selection;
export const selectProfile = (state: RootState) => state.session.profile;
export const selectRestoreRevision = (state: RootState) => state.session.restoreRevision;
export const selectSessionConfirmed = (state: RootState) => {
    const { selection, profile, restoreRevision, confirmedRevision } = state.session;
    return restoreRevision === confirmedRevision && matchesProfile(selection, profile);
};
export const selectConnection = (state: RootState) => state.session.connection;
export const selectExpired = (state: RootState) => state.session.expired;
export const selectHasSessionCandidates = (state: RootState) => state.session.available.length > 0;

// Results belong to the exact chooser visit, not simply a matching URL.
export const selectSessionCandidates = createSelector(
    [
        (state: RootState) => state.session.available,
        (state: RootState) => state.session.candidateCheck,
        (state: RootState) => state.navigation.page,
        (state: RootState) => state.navigation.revision,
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
