import type { ZodType } from 'zod';

// A decoder asserts the wire contract, not the user's authorization.
// Never include response payloads or proofs in validation exceptions.
export function decode<T>(value: T, predicate: (value: T) => boolean): T {
    if (!predicate(value)) throw new Error('unexpected_response');
    return value;
}

export function isObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Keep IDs as strings: numeric conversion can lose precision.
export function isID(value: unknown): value is string {
    return typeof value === 'string' && /^[1-9][0-9]*$/.test(value);
}

// Canonical positive signed int64 ID used by Go session/workspace selectors.
export function isBoundedID(value: unknown): value is string {
    return isID(value) && (value.length < 19 ||
        (value.length === 19 && value <= '9223372036854775807'));
}

export const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
export const isString = (value: unknown): value is string => typeof value === 'string';
export const isDate = (value: unknown): value is string =>
    isString(value) && Number.isFinite(Date.parse(value));

// One response error boundary: never propagate validation issues containing wire data.
export function decodeSchema<T>(value: unknown, schema: ZodType<T>): T {
    const result = schema.safeParse(value);
    if (!result.success) throw new Error('unexpected_response');
    return result.data;
}
