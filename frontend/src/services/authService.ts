import { api } from '../core/http/api.ts';
import type { RequestOptions } from '../core/http/api.ts';
import {
    decodeReauthentication,
    decodeRecoveryRequest,
    decodeResetLink,
    decodePasswordReset,
    decodePrimaryLogin,
    decodeGoogleStart,
    decodeRegistrationStart,
    decodeRegistrationDelivery,
    decodeRegistrationStatus,
    decodeVerifiedRegistration,
} from '../schemas/auth.schema.ts';
import { decodeSignInRequired } from '../schemas/account.schema.ts';

type RegisterRequest = { username: string; email: string; password: string };
type LoginRequest = { identifier: string; password: string; staySignedIn: boolean; browserToken: string };
type RegistrationProof = { email: string; browserToken: string };
type ResetLink = { email: string; resetToken: string };
type ReauthenticateRequest = {
    purpose: 'change_password' | 'change_email' | 'unlink_google';
    currentPassword: string;
    factor?: string;
    code?: string;
};
type GoogleCallback = {
    code: string;
    state: string;
    browserToken: string;
    password?: string;
    factor?: string;
    mfaCode?: string;
};

// Proof-bearing operations are explicit and never cached in Redux.
export const authService = {
    register: (body: RegisterRequest) =>
        api.public.post('/auth/register', body)
            .then(data => decodeRegistrationStart(data, 'verification_required')),
    resendRegistration: (body: RegistrationProof) =>
        api.public.post('/auth/register/resend', body)
            .then(data => decodeRegistrationDelivery(data, ['verification_required'])),
    verifyRegistration: (body: RegistrationProof & { code: string }) =>
        api.public.post('/auth/register/verify', body)
            .then(data => decodeVerifiedRegistration(data, body.email)),
    verifyRegistrationLink: (body: RegistrationProof & { linkToken: string }) =>
        api.public.post('/auth/register/verify/link', body)
            .then(data => decodeVerifiedRegistration(data, body.email)),
    registrationStatus: (body: RegistrationProof) =>
        api.public.post('/auth/register/status', body).then(decodeRegistrationStatus),
    login: (body: LoginRequest) =>
        api.issuance.post('/auth/login', body).then(decodePrimaryLogin),
    reset: (body: ResetLink & { password: string }) =>
        api.public.post('/auth/password/reset', body).then(decodePasswordReset),
    reauthenticate: (body: ReauthenticateRequest, sessionId: string) =>
        api.session(sessionId).post('/auth/reauth', body).then(decodeReauthentication),
    forgotLink: (body: { email: string }) =>
        api.public.post('/auth/password/forgot', body).then(decodeRecoveryRequest),
    validateResetLink: (body: ResetLink, options?: RequestOptions) =>
        api.public.post('/auth/password/reset/link/validate', body, options).then(decodeResetLink),
    googleStart: (intent: 'login' | 'link', sessionId?: string, staySignedIn = false) => {
        if (intent === 'link' && !sessionId) throw new Error('invalid_session_id');
        const client = intent === 'link' && sessionId ? api.session(sessionId) : api.public;
        return client.post('/auth/google/start', { intent, staySignedIn }).then(decodeGoogleStart);
    },
    googleComplete: (body: GoogleCallback, sessionId?: string) =>
        sessionId
            ? api.session(sessionId).post('/auth/google/complete', body)
                .then(data => decodeSignInRequired(data, 'google_linked'))
            : api.issuance.post('/auth/google/complete', body).then(decodePrimaryLogin),
};
