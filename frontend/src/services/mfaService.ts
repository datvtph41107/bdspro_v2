import { api } from '../core/http/api.ts';
import type { RequestOptions } from '../core/http/request.ts';
import { isObject } from '../core/http/contract.ts';
import { decodeCookieLogin } from '../schemas/auth.schema.ts';
import { decodeMFAStatus, decodeEnrollmentCanceled } from '../schemas/mfa.schema.ts';
import { decodeSignInRequired } from '../schemas/account.schema.ts';
import { parseEnrollment, readRecoverySet } from '../core/security/mfa-enrollment.js';

type FactorProof = { factor: 'totp' | 'recovery'; code: string };
type MFALoginRequest = FactorProof & { loginProof: string; browserToken: string };
type PasswordProof = FactorProof & { currentPassword: string };
type EnrollmentRequest = { generation: string };

// Enrollment and recovery values must remain local to the active view.
export const mfaService = {
    completeMFA: (body: MFALoginRequest) =>
        api.issuance.post('/auth/mfa/complete', body).then(decodeCookieLogin),
    mfaStatus: (sessionId: string, options?: RequestOptions) =>
        api.session(sessionId).get('/me/mfa', options).then(decodeMFAStatus),
    startMFAEnrollment: (body: { currentPassword: string }, sessionId: string) =>
        api.session(sessionId).post('/me/mfa/enroll/start', body).then(data => {
            if (!isObject(data) || typeof data.provisioningURI !== 'string') {
                throw new Error('unexpected_response');
            }
            return { ...parseEnrollment(data), uri: data.provisioningURI };
        }),
    confirmMFAEnrollment: (body: EnrollmentRequest & { code: string }, sessionId: string) =>
        api.session(sessionId).post('/me/mfa/enroll/confirm', body)
            .then(data => readRecoverySet(data, 'mfa_enabled')),
    cancelMFAEnrollment: (body: EnrollmentRequest, sessionId: string) =>
        api.session(sessionId).post('/me/mfa/enroll/cancel', body).then(decodeEnrollmentCanceled),
    regenerateRecoveryCodes: (body: PasswordProof, sessionId: string) =>
        api.session(sessionId).post('/me/mfa/recovery/regenerate', body)
            .then(data => readRecoverySet(data, 'recovery_codes_regenerated')),
    disableMFA: (body: PasswordProof, sessionId: string) =>
        api.session(sessionId).post('/me/mfa/disable', body)
            .then(data => decodeSignInRequired(data, 'mfa_disabled')),
};
