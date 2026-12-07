// Public, tab-scoped navigation correlation only. Never an OAuth state,
// credential, session selector, proof, authorization decision or server grant.
const KEY = 'bdspro.local.auth-interaction.v1';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type StorageAccess = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

// Dependencies are injectable for tests; storage is optional, not a gate.
export function createAuthInteraction(
    storage: () => StorageAccess = () => sessionStorage,
    generate: () => string = () => crypto.randomUUID(),
) {
    let id: string | null = null;
    let initialized = false;
    function clear() {
        if (initialized && !id) return;
        id = null;
        initialized = true;
        try { storage().removeItem(KEY); } catch { /* optional metadata */ }
    }
    function current() {
        if (!initialized) {
            initialized = true;
            try {
                const saved = storage().getItem(KEY);
                if (saved && UUID.test(saved)) id = saved;
            } catch { /* optional metadata */ }
        }
        if (!id) {
            try {
                const value = generate();
                if (!UUID.test(value)) return null;
                id = value;
                try { storage().setItem(KEY, value); } catch { /* tab memory */ }
            } catch { return null; }
        }
        return id;
    }

    return {
        // Never adopt an identifier provided in a URL. Preserve the local
        // interaction across Login and Continue and same-tab document reloads.
        path(pathname: string, enabled: boolean) {
            if (!enabled) { clear(); return pathname; }
            const value = current();
            return value ? pathname + '?authFlowId=' + encodeURIComponent(value) : pathname;
        },
    };
}
