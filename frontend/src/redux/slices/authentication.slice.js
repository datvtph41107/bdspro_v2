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
        setCooldown(state, { payload }) {
            state.until = payload;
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
    setEmail, setStaySignedIn, setNewEmail, setCooldown,
    clearVerificationDraft, resetNavigationDraft,
} = slice.actions;

export const selectEmail = state => state.authentication.email;
export const selectStaySignedIn = state => state.authentication.staySignedIn;
export const selectNewEmail = state => state.authentication.newEmail;
export const selectCooldown = state => state.authentication.until;
export default slice.reducer;
