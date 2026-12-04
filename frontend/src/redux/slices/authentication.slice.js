import { createSlice } from '@reduxjs/toolkit';
import { routePublic } from '../../config/routes.config.js';

// Only non-credential values shared across authentication screens.
// Passwords, OTPs, proof tokens, callbacks and runtime objects stay outside Redux.
export function initialAuthentication(email = '', staySignedIn = false) {
    return {
        email,
        staySignedIn,
        newEmail: '',
        until: 0,
    };
}

const slice = createSlice({
    name: 'authentication',
    initialState: initialAuthentication(),
    reducers: {
        setEmail(state, { payload }) {
            state.email = payload;
        },
        setStaySignedIn(state, { payload }) {
            state.staySignedIn = payload;
        },
        setNewEmail(state, { payload }) {
            state.newEmail = payload;
        },
        startCooldown: {
            prepare(value = 60) {
                const seconds = Number(value);
                const now = Date.now();
                const deadline = now + seconds * 1000;
                return { payload: Number.isSafeInteger(seconds) && seconds >= 0 &&
                    Number.isSafeInteger(deadline) ? deadline : now };
            },
            reducer(state, { payload }) {
                // A shorter retry hint cannot remove an existing live restriction.
                state.until = Math.max(state.until, payload);
            },
        },
        clearCountdown(state) {
            state.until = 0;
        },
        clearVerificationDraft(state) {
            state.newEmail = '';
            state.until = 0;
        },
        resetNavigationDraft(state, { payload: page }) {
            state.staySignedIn = page === routePublic.signUp.id;
            if (page === routePublic.forgotPassword.id && !state.email.includes('@')) {
                state.email = '';
            }
        },
    },
});

export const {
    setEmail, setStaySignedIn, setNewEmail, startCooldown, clearCountdown,
    clearVerificationDraft, resetNavigationDraft,
} = slice.actions;

export const selectEmail = state => state.authentication.email;
export const selectStaySignedIn = state => state.authentication.staySignedIn;
export const selectNewEmail = state => state.authentication.newEmail;
export const selectCooldown = state => state.authentication.until;
export default slice.reducer;
