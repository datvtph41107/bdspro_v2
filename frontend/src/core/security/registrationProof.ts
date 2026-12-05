import { isObject } from '../http/contract.ts';

const REGISTRATION = 'bdspro.local.registration.';
type RegistrationProof = { email: string; browserToken: string; expiresAt: number; until: number };

function registrationKey(email: string) {
    return REGISTRATION + email.trim().toLowerCase();
}

function proofMetadata(value: unknown, email: unknown): RegistrationProof | null {
    if (!isObject(value) || typeof email !== 'string' || !email || value.email !== email ||
        typeof value.browserToken !== 'string' || !value.browserToken ||
        typeof value.expiresAt !== 'number' || !Number.isFinite(value.expiresAt) ||
        typeof value.until !== 'number' || !Number.isFinite(value.until) ||
        value.expiresAt > value.until || Date.now() >= value.until) return null;
    return { email, browserToken: value.browserToken, expiresAt: value.expiresAt, until: value.until };
}

export function pendingRegistration(email: string) {
    try {
        const address = email.trim().toLowerCase();
        return proofMetadata(JSON.parse(localStorage.getItem(registrationKey(address)) || 'null'), address);
    } catch { return null; }
}

export function savePendingRegistration(next: unknown) {
    const value = proofMetadata(next, isObject(next) ? next.email : undefined);
    if (!value) return;
    try { localStorage.setItem(registrationKey(value.email), JSON.stringify(value)); } catch {}
}
