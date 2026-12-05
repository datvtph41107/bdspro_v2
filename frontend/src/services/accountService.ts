import { api } from '../core/http/api.ts';
import type { RequestOptions } from '../core/http/request.ts';
import { decode } from '../core/http/contract.ts';
import {
    decodeUser,
    decodeProfile,
    decodeRestoreProfile,
    decodeSignInMethods,
    decodeSecurityHistory,
    decodeAccountExport,
    decodeDeletion,
    decodeEmailChangeRequest,
    decodeEmailChangeVerification,
    decodeSignInRequired,
    decodeProfileSaved,
    decodeEmailChangeReauth,
} from '../schemas/account.schema.ts';
import type { ProfileRequest } from '../schemas/account.schema.ts';

type ReauthRequest = { reauthToken: string };
type DeleteAccountRequest = {
    currentPassword: string;
    confirmEmail: string;
    factor?: string;
    code?: string;
};
type EmailChangeRequest = ReauthRequest & { newEmail: string };
type EmailChangeVerification = { newEmail: string; linkToken: string };
type PasswordChangeRequest = ReauthRequest & { newPassword: string; signOutOthers: boolean };

// Session selection is explicit. Response types derive from the wire schemas;
// raw proof-bearing bodies stay in the calling operation, outside Redux.
export const accountService = {
    me: (sessionId: string) =>
        api.session(sessionId).get('/me').then(decodeUser),
    deleteAccount: (body: DeleteAccountRequest, sessionId: string) =>
        api.session(sessionId).post('/me/delete', body).then(decodeDeletion),
    securityHistory: (sessionId: string, options?: RequestOptions) =>
        api.session(sessionId).get('/me/security-history', options).then(decodeSecurityHistory),
    exportAccountData: (sessionId: string) =>
        api.session(sessionId).post('/me/data/export').then(decodeAccountExport),
    signInMethods: (sessionId: string, options?: RequestOptions) =>
        api.session(sessionId).get('/me/sign-in-methods', options).then(decodeSignInMethods),
    unlinkGoogle: (body: ReauthRequest, sessionId: string) =>
        api.session(sessionId).post('/me/sign-in-methods/google/unlink', body)
            .then(data => decodeSignInRequired(data, 'google_unlinked')),
    requestEmailChangeReauth: (sessionId: string) =>
        api.session(sessionId).post('/me/email/change/reauth').then(decodeEmailChangeReauth),
    requestEmailChange: (body: EmailChangeRequest, sessionId: string) => {
        const email = body.newEmail.trim().toLowerCase();
        return api.session(sessionId).post('/me/email/change/request', body)
            .then(decodeEmailChangeRequest)
            .then(data => decode(data, value => value.newEmail === email));
    },
    verifyEmailChange: (body: EmailChangeVerification, sessionId: string) => {
        const email = body.newEmail.trim().toLowerCase();
        return api.session(sessionId).post('/me/email/change/verify', body)
            .then(decodeEmailChangeVerification)
            .then(data => decode(data, value => value.email === email));
    },
    changePassword: (body: PasswordChangeRequest, sessionId: string) =>
        api.session(sessionId).post('/me/password/change', body)
            .then(data => decodeSignInRequired(data, 'password_changed')),
    profile: (sessionId: string, options?: RequestOptions) =>
        api.session(sessionId).get('/me/profile', options).then(decodeProfile),
    restoreProfile: (sessionId: string, options?: RequestOptions) =>
        api.session(sessionId).get('/me/profile', options).then(decodeRestoreProfile),
    saveProfile: (body: ProfileRequest, sessionId: string) =>
        api.session(sessionId).put('/me/profile', body).then(decodeProfileSaved),
};
