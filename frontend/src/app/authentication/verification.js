import { createContext, useContext, useLayoutEffect, useRef } from 'react';

// One instance per application. Only startup proofs and the active cleanup
// callback live here; Redux stores shared non-credential drafts separately.
/** @typedef {ReturnType<typeof import('../../core/security/authLinks.ts').consumeAuthProofs>} AuthProofs */
/** @param {AuthProofs} runtime @param {() => void} clearDraft */
export function createVerification(runtime, clearDraft) {
    /** @type {Partial<AuthProofs>} */
    let startup = {
        initialRegistrationLink: runtime.initialRegistrationLink,
        initialResetLink: runtime.initialResetLink,
        initialEmailChangeLink: runtime.initialEmailChangeLink,
        initialEmailChangeAuthorization: runtime.initialEmailChangeAuthorization,
        initialCallback: runtime.initialCallback,
    };
    /** @type {(() => void) | null} */
    let cleanup = null;

    return {
        readStartup: () => startup,
        /** @param {() => void} clear */
        register(clear) {
            cleanup = clear;
            startup = {};
            return () => {
                if (cleanup === clear) cleanup = null;
            };
        },
        clear() {
            cleanup?.();
            startup = {};
            clearDraft();
        },
    };
}

/** @type {import('react').Context<ReturnType<typeof createVerification> | null>} */
export const VerificationContext = createContext(null);

export function useVerification() {
    const verification = useContext(VerificationContext);
    if (!verification) throw new Error('Verification provider missing');
    return verification;
}

// Preserve the active owner's latest cleanup without registering again on
// every render. The owner also invalidates its asynchronous work on unmount.
/** @param {() => void} clear */
export function useVerificationCleanup(clear) {
    const verification = useVerification();
    const latest = useRef(clear);
    useLayoutEffect(() => { latest.current = clear; }, [clear]);
    useLayoutEffect(() => verification.register(() => latest.current()), [verification]);
}
