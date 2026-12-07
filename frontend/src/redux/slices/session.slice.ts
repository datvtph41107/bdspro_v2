import { createSelector, createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { sessionMetadata, sameRecord, matchesProfile, sessionKey } from '../../core/session/sessionStorage.ts';
import type { SessionRecord } from '../../core/session/sessionStorage.ts';
import type { RememberedAccount } from '../../core/session/rememberedAccounts.ts';
import type { ConfirmedProfile } from '../../schemas/account.schema.ts';
import type { RootState } from '../store.ts';
import { routePublic } from '../../config/routes.config.ts';

type CandidateKind = 'valid' | 'invalid' | 'unavailable';
type CandidateResult = { key: string; kind: CandidateKind };
type CandidateCheck = { page: string; routeRevision: number; restoreRevision: number; results: CandidateResult[]; discoveryUnavailable: boolean };

// Keep canonical account metadata in available; a check is only evidence
// for that candidate identity/address, not a second copy of the account.
function candidateKey(record: SessionRecord) {
    return JSON.stringify([sessionKey(record), record.user.email]);
}
type Connection = 'online' | 'unavailable';
type Expired = { user: SessionRecord['user']; reason?: string };
type SessionState = {
    selection: SessionRecord | null;
    profile: ConfirmedProfile | null;
    restoreRevision: number;
    confirmedRevision: number | null;
    available: SessionRecord[];
    remembered: RememberedAccount[];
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

export function initialSession(record: unknown = null, candidates: readonly unknown[] = [], remembered: RememberedAccount[] = []): SessionState {
    return {
        selection: sessionMetadata(record),
        profile: null,
        restoreRevision: 0,
        confirmedRevision: null,
        available: candidateRecords(candidates),
        remembered,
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
                    if (state.candidateCheck) {
                        const keys = new Set(payload.map(candidateKey));
                        state.candidateCheck.results = state.candidateCheck.results.filter(item => keys.has(item.key));
                    }
                }
            },
        },
        receiveRememberedAccounts(state, { payload }: PayloadAction<RememberedAccount[]>) {
            if (JSON.stringify(state.remembered) !== JSON.stringify(payload)) state.remembered = payload;
        },
        receiveCandidateCheck: {
            prepare: (page: string, routeRevision: number, restoreRevision: number, results: readonly { record: unknown; kind: string }[], discoveryUnavailable = false) => {
                const inspected: CandidateResult[] = [];
                for (const { record, kind } of results) {
                    const metadata = sessionMetadata(record);
                    if (metadata && (kind === 'valid' || kind === 'invalid' || kind === 'unavailable')) {
                        inspected.push({ key: candidateKey(metadata), kind });
                    }
                }
                return { payload: { page, routeRevision, restoreRevision, results: inspected, discoveryUnavailable } };
            },
            reducer(state, { payload }: PayloadAction<CandidateCheck>) {
                if (payload.restoreRevision !== state.restoreRevision) return;
                const keys = new Set(state.available.map(candidateKey));
                const results = payload.results.filter(item => keys.has(item.key));
                const previous = state.candidateCheck;
                if (!previous || previous.page !== payload.page ||
                    previous.routeRevision !== payload.routeRevision ||
                    previous.restoreRevision !== payload.restoreRevision ||
                    previous.discoveryUnavailable !== payload.discoveryUnavailable ||
                    previous.results.length !== results.length ||
                    previous.results.some((item, index) =>
                        item.key !== results[index].key || item.kind !== results[index].kind)) {
                    state.candidateCheck = { ...payload, results };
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
    selectSession, retryProfile, receiveProfile, receiveCandidates, receiveRememberedAccounts, receiveCandidateCheck, setConnection, setExpired,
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
export const selectHasRememberedAccounts = (state: RootState) => state.session.remembered.length > 0;

// Results belong to the exact chooser visit, not simply a matching URL.
export const selectSessionCandidates = createSelector(
    [
        (state: RootState) => state.session.available,
        (state: RootState) => state.session.remembered,
        (state: RootState) => state.session.candidateCheck,
        (state: RootState) => state.navigation.page,
        (state: RootState) => state.navigation.revision,
        selectRestoreRevision,
    ],
    (available, remembered, candidateCheck, page, revision, restoreRevision) => {
        const currentCheck = candidateCheck?.page === page && candidateCheck.routeRevision === revision &&
            candidateCheck.restoreRevision === restoreRevision ? candidateCheck : null;
        const inspected = currentCheck?.results ?? [];
        const kinds = new Map(inspected.map(item => [item.key, item.kind]));
        const verifiedCandidates: SessionRecord[] = [];
        let candidateUnavailable = Boolean(currentCheck?.discoveryUnavailable);
        let candidatesPending = page === routePublic.continueAccount.id && !currentCheck;
        for (const record of available) {
            const kind = kinds.get(candidateKey(record));
            if (kind === 'valid') verifiedCandidates.push(record);
            else if (kind === 'unavailable') candidateUnavailable = true;
            else if (kind === undefined) candidatesPending = true;
        }
        const rememberedOnly = remembered.filter(account => !available.some(record =>
            account.id ? record.user.id === account.id : record.user.email === account.email));
        return {
            available,
            rememberedOnly,
            verifiedCandidates,
            candidateUnavailable,
            candidatesPending,
            chooserWaiting: page === routePublic.continueAccount.id && !verifiedCandidates.length && !rememberedOnly.length,
        };
    },
);
export default slice.reducer;
