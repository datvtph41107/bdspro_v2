import { z } from 'zod';
import { decodeSchema, isID, isDate, isObject } from '../core/http/contract.ts';
import { sessionSchema } from './session.schema.ts';

export const userSchema = z.object({
    id: z.string().refine(isID),
    email: z.string(),
    displayName: z.string(),
    username: z.string().optional(),
    emailVerified: z.boolean(),
    hasPassword: z.boolean(),
});

export type User = z.infer<typeof userSchema>;

export function decodeUser(data: unknown): User {
    return decodeSchema(data, userSchema);
}

const profileDetailsSchema = z.object({
    isPublic: z.boolean(),
    bio: z.string(),
    website: z.string(),
    twitterUsername: z.string(),
    githubUsername: z.string(),
});

export type ProfileDetails = z.infer<typeof profileDetailsSchema>;
export const emptyProfileDetails = (): ProfileDetails => ({
    isPublic: false,
    bio: '',
    website: '',
    twitterUsername: '',
    githubUsername: '',
});

const profileSchema = z.object({
    user: userSchema,
    occupation: z.string(),
    onboardingCompleted: z.boolean(),
    details: profileDetailsSchema.default(emptyProfileDetails),
});

const restoreProfileSchema = profileSchema.extend({
    session: sessionSchema.refine(value => value.current),
});

export type ProfileResponse = z.infer<typeof profileSchema>;
export type ConfirmedProfile = z.infer<typeof restoreProfileSchema>;
export type ProfileRequest = Pick<User, 'displayName' | 'username'> & {
    occupation: string;
    details?: ProfileDetails;
};

export function decodeProfile(data: unknown): ProfileResponse {
    return decodeSchema(data, profileSchema);
}

export function decodeRestoreProfile(data: unknown): ConfirmedProfile {
    return decodeSchema(data, restoreProfileSchema);
}

const signInMethodsSchema = z.object({
    password: z.object({ configured: z.boolean() }),
    google: z.object({ connected: z.boolean(), available: z.boolean() }),
    canUnlinkGoogle: z.boolean(),
});

export type SignInMethodsResponse = z.infer<typeof signInMethodsSchema>;

export function decodeSignInMethods(data: unknown): SignInMethodsResponse {
    return decodeSchema(data, signInMethodsSchema);
}

// The export is a downloadable server document. Validate the minimum contract
// but retain all server-provided fields rather than projecting them away.
const securityEventSchema = z.looseObject({
    event: z.string().min(1),
    occurredAt: z.string().refine(isDate),
});

// Ordinary display history follows the explicit SQL event/time projection.
// Keep the export document's loose schema separate to preserve downloaded fields.
const securityHistorySchema = z.object({
    events: z.array(z.object(securityEventSchema.shape)),
});

export type SecurityHistory = z.infer<typeof securityHistorySchema>;

const accountExportSchema = z.looseObject({
    data: z.looseObject({
        account: z.looseObject({ id: z.string().refine(isID), email: z.string() }),
        exportedAt: z.string().refine(isDate),
    }),
    recentSecurityEvents: z.array(securityEventSchema),
});

export function decodeSecurityHistory(data: unknown): SecurityHistory {
    return decodeSchema(data, securityHistorySchema);
}

export function decodeAccountExport(data: unknown) {
    return decodeSchema(data, accountExportSchema);
}

const nonnegativeInteger = z.number().refine(value => Number.isInteger(value) && value >= 0);
const profileSavedSchema = z.object({ status: z.literal('profile_saved') });
const emailChangeReauthSchema = z.object({
    status: z.literal('current_email_verification_required'),
    expiresIn: nonnegativeInteger,
});
const emailChangeRequestSchema = z.object({
    status: z.literal('email_change_verification_required'),
    newEmail: z.string().min(1),
    expiresIn: nonnegativeInteger,
    retryAfter: nonnegativeInteger,
});

export function decodeProfileSaved(data: unknown) {
    return decodeSchema(data, profileSavedSchema);
}

export function decodeEmailChangeReauth(data: unknown) {
    return decodeSchema(data, emailChangeReauthSchema);
}

export function decodeEmailChangeRequest(data: unknown) {
    return decodeSchema(data, emailChangeRequestSchema);
}

// A mutation requiring fresh sign-in must never issue a replacement credential.
export function decodeSignInRequired<S extends string>(data: unknown, status: S) {
    if (!isObject(data) || ['session', 'user', 'accessToken', 'tokenType', 'loginProof', 'transport'].some(key => Object.hasOwn(data, key))) {
        throw new Error('unexpected_response');
    }
    return decodeSchema(data, z.looseObject({
        status: z.literal(status),
        signInRequired: z.literal(true),
    }));
}

export function decodeEmailChangeVerification(data: unknown) {
    const result = decodeSignInRequired(data, 'email_changed');
    return decodeSchema(result, z.object({
        status: z.literal('email_changed'),
        signInRequired: z.literal(true),
        email: z.string().min(1),
    }));
}

export function decodeDeletion(data: unknown) {
    return decodeSignInRequired(data, 'account_deleted');
}
