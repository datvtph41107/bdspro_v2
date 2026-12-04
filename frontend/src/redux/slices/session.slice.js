import { createSlice } from '@reduxjs/toolkit';
import { sessionMetadata } from '../../core/session/session-store.js';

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

export function initialSession(record = null) {
    return { selection: sessionMetadata(record), profile: null };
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
            },
        },
        receiveProfile: {
            prepare: (record, profile) => ({
                payload: { selection: sessionMetadata(record), profile: profileData(profile) },
            }),
            reducer(state, { payload }) {
                state.selection = payload.selection;
                state.profile = payload.profile;
            },
        },
    },
});

export const { selectSession, receiveProfile } = slice.actions;
export const selectSelectedSession = state => state.session.selection;
export const selectProfile = state => state.session.profile;
export default slice.reducer;
