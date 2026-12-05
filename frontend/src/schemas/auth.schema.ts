import { z } from 'zod';
import { decodeSchema, isDate, isObject } from '../core/http/contract.ts';
import { sessionSchema } from './session.schema.ts';
import { userSchema } from './account.schema.ts';

const nonnegativeInteger = z.number().refine(value => Number.isInteger(value) && value >= 0);
const positiveInteger = z.number().refine(value => Number.isInteger(value) && value > 0);
const date = z.string().refine(isDate);

const registrationTimingSchema = z.object({
    expiresAt: date,
    resendUntil: date,
}).refine(value => Date.parse(value.expiresAt) <= Date.parse(value.resendUntil));

export function decodeRegistrationTiming(data: unknown) {
    const timing = decodeSchema(data, registrationTimingSchema);
    return { expiresAt: Date.parse(timing.expiresAt), until: Date.parse(timing.resendUntil) };
}

const reauthenticationSchema = z.object({
    status: z.literal('reauthenticated'),
    reauthToken: z.string().min(1),
    expiresIn: positiveInteger,
});

export function decodeReauthentication(data: unknown) {
    return decodeSchema(data, reauthenticationSchema);
}

const recoveryRequestSchema = z.object({
    status: z.literal('recovery_requested'),
    retryAfter: nonnegativeInteger,
});

export function decodeRecoveryRequest(data: unknown) {
    return decodeSchema(data, recoveryRequestSchema);
}

const resetLinkSchema = z.object({ status: z.literal('reset_link_valid') });
const passwordResetSchema = z.object({ status: z.literal('password_reset') });

export function decodeResetLink(data: unknown) {
    return decodeSchema(data, resetLinkSchema);
}

export function decodePasswordReset(data: unknown) {
    return decodeSchema(data, passwordResetSchema);
}

const cookieLoginSchema = z.object({
    transport: z.literal('cookie'),
    user: userSchema,
    session: sessionSchema.refine(value => value.current),
    expiresAt: date,
}).refine(value => Date.parse(value.expiresAt) === Date.parse(value.session.expiresAt));

// This branch is only classified here, not authenticated. The complete MFA
// challenge must be checked together with the transient browser token.
const pendingMFASchema = z.looseObject({ status: z.literal('mfa_required') });

export type CookieLogin = z.infer<typeof cookieLoginSchema>;
export type LoginResponse = CookieLogin | z.infer<typeof pendingMFASchema>;

export function decodeCookieLogin(data: unknown): CookieLogin {
    if (!isObject(data) || ['accessToken', 'tokenType', 'loginProof'].some(key => Object.hasOwn(data, key))) {
        throw new Error('unexpected_response');
    }
    return decodeSchema(data, cookieLoginSchema);
}

export function decodePrimaryLogin(data: unknown): LoginResponse {
    return isObject(data) && data.status === 'mfa_required'
        ? decodeSchema(data, pendingMFASchema)
        : decodeCookieLogin(data);
}

const googleStartSchema = z.object({
    authorizationUrl: z.string(),
    browserToken: z.string().min(1),
    expiresIn: z.literal('600'),
});

export function decodeGoogleStart(data: unknown) {
    const result = decodeSchema(data, googleStartSchema);
    let url: URL;
    try { url = new URL(result.authorizationUrl); }
    catch { throw new Error('invalid_google_authorization_url'); }
    if (url.origin !== 'https://accounts.google.com' || url.pathname !== '/o/oauth2/v2/auth' ||
        url.username || url.password || url.hash || url.searchParams.getAll('state').length !== 1 ||
        !url.searchParams.get('state')) {
        throw new Error('invalid_google_authorization_url');
    }
    return result;
}

// Status is intentionally distinct from delivery. The caller validates
// timing when a pending registration must be restored; verified needs no timing.
const registrationStatusSchema = z.looseObject({
    status: z.enum(['account_verified', 'verification_required', 'verification_expired']),
});

export function decodeRegistrationStatus(data: unknown) {
    return decodeSchema(data, registrationStatusSchema);
}

export function decodeVerifiedRegistration(data: unknown, email: string) {
    if (!isObject(data) || ['session', 'accessToken', 'tokenType'].some(key => Object.hasOwn(data, key))) {
        throw new Error('unexpected_response');
    }
    const user = decodeSchema(data, userSchema);
    if (user.email !== email || !user.emailVerified || !user.hasPassword) {
        throw new Error('unexpected_response');
    }
    return user;
}

const registrationDeliverySchema = registrationTimingSchema.safeExtend({
    status: z.string(),
    retryAfter: nonnegativeInteger,
});

export function decodeRegistrationDelivery(data: unknown, allowedStatuses: readonly string[]) {
    const delivery = decodeSchema(data, registrationDeliverySchema);
    if (!allowedStatuses.includes(delivery.status)) throw new Error('unexpected_response');
    return { expiresAt: Date.parse(delivery.expiresAt), until: Date.parse(delivery.resendUntil) };
}
