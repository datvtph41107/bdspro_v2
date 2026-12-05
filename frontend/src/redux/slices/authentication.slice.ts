import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../store.ts';
import { routePublic } from '../../config/routes.config.ts';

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
        setEmail(state, { payload }: PayloadAction<string>) {
            state.email = payload;
        },
        setStaySignedIn(state, { payload }: PayloadAction<boolean>) {
            state.staySignedIn = payload;
        },
        setNewEmail(state, { payload }: PayloadAction<string>) {
            state.newEmail = payload;
        },
        startCooldown: {
            prepare(value: number | string = 60) {
                const seconds = Number(value);
                const now = Date.now();
                const deadline = now + seconds * 1000;
                return { payload: Number.isSafeInteger(seconds) && seconds >= 0 &&
                    Number.isSafeInteger(deadline) ? deadline : now };
            },
            reducer(state, { payload }: PayloadAction<number>) {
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
        resetNavigationDraft(state, { payload: page }: PayloadAction<string>) {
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

export const selectEmail = (state: RootState) => state.authentication.email;
export const selectStaySignedIn = (state: RootState) => state.authentication.staySignedIn;
export const selectNewEmail = (state: RootState) => state.authentication.newEmail;
export const selectCooldown = (state: RootState) => state.authentication.until;
export default slice.reducer;
