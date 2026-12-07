import { z } from 'zod';
import { decodeSchema, isDate, isObject } from '../core/http/contract.ts';
import { sessionSchema } from './session.schema.ts';
import { userSchema } from './account.schema.ts';
import { decodeMFALoginProof } from '../core/security/mfaLogin.ts';
import type { MFALoginProof } from '../core/security/mfaLogin.ts';

const nonnegativeInteger = z.number().refine(value => Number.isInteger(value) && value >= 0);
const positiveInteger = z.number().refine(value => Number.isInteger(value) && value > 0);
const date = z.string().refine(isDate);

const registrationTimingSchema = z.object({
    expiresAt: date,
    resendUntil: date,
}).refine(value => Date.parse(value.expiresAt) <= Date.parse(value.resendUntil));

function registrationTiming(timing: z.infer<typeof registrationTimingSchema>) {
    return { expiresAt: Date.parse(timing.expiresAt), until: Date.parse(timing.resendUntil) };
}

export function decodeRegistrationTiming(data: unknown) {
    return registrationTiming(decodeSchema(data, registrationTimingSchema));
}

// Go registrationResponse: timing is shared; only initial issuance returns
// the browser token. Normalize dates exactly once before updating UI state.
const registrationDeliverySchema = registrationTimingSchema.safeExtend({
    status: z.string(),
    retryAfter: nonnegativeInteger,
});

const registrationStartSchema = registrationDeliverySchema.safeExtend({
    status: z.enum(['verification_required', 'delivery_failed']),
    browserToken: z.string().min(1),
});

type RegistrationDelivery<S extends string> = {
    status: S;
    expiresAt: number;
    until: number;
    retryAfter: number;
};

function registrationDelivery<S extends string>(
    data: z.infer<typeof registrationDeliverySchema>,
    status: S,
): RegistrationDelivery<S> {
    return { status, ...registrationTiming(data), retryAfter: data.retryAfter };
}

export function decodeRegistrationDelivery<const S extends string>(data: unknown, allowedStatuses: readonly S[]): RegistrationDelivery<S> {
    const delivery = decodeSchema(data, registrationDeliverySchema);
    const status = allowedStatuses.find(value => value === delivery.status);
    if (status === undefined) throw new Error('unexpected_response');
    return registrationDelivery(delivery, status);
}

export function decodeRegistrationStart<S extends 'verification_required' | 'delivery_failed'>(data: unknown, expectedStatus: S) {
    const result = decodeSchema(data, registrationStartSchema);
    if (result.status !== expectedStatus) throw new Error('unexpected_response');
    return { ...registrationDelivery(result, expectedStatus), browserToken: result.browserToken };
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

// The shared proof decoder validates the response. Only the active login
// owner may bind it to the transient browser token and establish a deadline.
export type CookieLogin = z.infer<typeof cookieLoginSchema>;
export type LoginResponse = CookieLogin | MFALoginProof;

export function decodeCookieLogin(data: unknown): CookieLogin {
    if (!isObject(data) || data.status === 'mfa_required' ||
        ['accessToken', 'tokenType', 'loginProof'].some(key => Object.hasOwn(data, key))) {
        throw new Error('unexpected_response');
    }
    return decodeSchema(data, cookieLoginSchema);
}

export function decodePrimaryLogin(data: unknown): LoginResponse {
    return isObject(data) && data.status === 'mfa_required'
        ? decodeMFALoginProof(data)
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

// A completion receipt has no timing or newly issued proof. Pending status
// must carry the same validated delivery timing as registration/resend.
const registrationVerifiedSchema = z.object({ status: z.literal('account_verified') });

export function decodeRegistrationStatus(data: unknown) {
    if (isObject(data) && data.status === 'account_verified') {
        return decodeSchema(data, registrationVerifiedSchema);
    }
    return decodeRegistrationDelivery(data, ['verification_required', 'verification_expired']);
}

export function decodeVerifiedRegistration(data: unknown, email: string) {
    if (!isObject(data) || ['session', 'accessToken', 'tokenType', 'loginProof', 'transport'].some(key => Object.hasOwn(data, key))) {
        throw new Error('unexpected_response');
    }
    const user = decodeSchema(data, userSchema);
    if (user.email !== email || !user.emailVerified || !user.hasPassword) {
        throw new Error('unexpected_response');
    }
    return user;
}

