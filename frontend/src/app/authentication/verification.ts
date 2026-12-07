import { createContext, useContext, useLayoutEffect, useRef } from 'react';
import type { consumeAuthProofs } from '../../core/security/authLinks.ts';

type AuthProofs = ReturnType<typeof consumeAuthProofs>;
type StartupProofs = { current: AuthProofs | null };
const emptyStartup: Readonly<Partial<AuthProofs>> = Object.freeze({});

// One application owner, one startup reference. A committed feature adopts
// its proof in its hook before register() releases the startup reference.
// Nothing here enters Redux, browser history or a second persistence store.
export function createVerification(startup: StartupProofs, clearDraft: () => void) {
    let cleanup: (() => void) | null = null;

    return {
        readStartup: (): Readonly<Partial<AuthProofs>> => startup.current ?? emptyStartup,
        register(clear: () => void) {
            cleanup = clear;
            startup.current = null;
            return () => {
                if (cleanup === clear) cleanup = null;
            };
        },
        clear() {
            startup.current = null;
            try {
                cleanup?.();
            } finally {
                clearDraft();
            }
        },
    };
}

export const VerificationContext = createContext<ReturnType<typeof createVerification> | null>(null);

export function useVerification() {
    const verification = useContext(VerificationContext);
    if (!verification) throw new Error('Verification provider missing');
    return verification;
}

// Update the committed cleanup callback without registering on every render.
export function useVerificationCleanup(clear: () => void) {
    const verification = useVerification();
    const latest = useRef(clear);
    useLayoutEffect(() => { latest.current = clear; }, [clear]);
    useLayoutEffect(() => verification.register(() => latest.current()), [verification]);
}
