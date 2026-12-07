import { z } from 'zod';
import { decodeSchema } from '../core/http/contract.ts';

export const mfaStatusSchema = z.object({
    enabled: z.boolean(),
    passwordConfigured: z.boolean(),
    recoveryCodesRemaining: z.number().int().min(0).max(10),
    enrollmentAvailable: z.boolean().optional(),
    managementAvailable: z.boolean().optional(),
}).refine(value =>
    (value.enabled || value.recoveryCodesRemaining === 0) &&
    (value.enrollmentAvailable !== true || (!value.enabled && value.passwordConfigured)) &&
    (value.managementAvailable !== true || (value.enabled && value.passwordConfigured)),
);

export type MFAStatus = z.infer<typeof mfaStatusSchema>;

export function decodeMFAStatus(data: unknown): MFAStatus {
    return decodeSchema(data, mfaStatusSchema);
}

const enrollmentCanceledSchema = z.object({
    status: z.literal('mfa_enrollment_canceled'),
});

export function decodeEnrollmentCanceled(data: unknown) {
    return decodeSchema(data, enrollmentCanceledSchema);
}
