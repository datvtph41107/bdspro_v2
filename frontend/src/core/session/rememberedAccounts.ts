import { isObject } from '../http/contract.ts';

export const rememberedAccountsKey = 'bdspro.local.remembered';
const REMEMBERED = rememberedAccountsKey;
type RememberedStatus = 'active' | 'signed_out' | 'expired';
export type RememberedAccount = {
    id?: string;
    email: string;
    displayName: string;
    status?: RememberedStatus;
};
type RememberedUser = Pick<RememberedAccount, 'id' | 'email'> & { displayName?: string };

export function rememberedAccounts(): RememberedAccount[] {
    try {
        const list: unknown = JSON.parse(localStorage.getItem(REMEMBERED) || '[]');
        if (!Array.isArray(list)) return [];
        const accounts: RememberedAccount[] = [];
        for (const item of list) {
            if (!isObject(item) || typeof item.email !== 'string' || typeof item.displayName !== 'string') continue;
            const status = item.status === 'active' || item.status === 'signed_out' || item.status === 'expired'
                ? item.status : undefined;
            accounts.push({
                ...(typeof item.id === 'string' ? { id: item.id } : {}),
                email: item.email,
                displayName: item.displayName,
                ...(status === undefined ? {} : { status }),
            });
            if (accounts.length === 5) break;
        }
        return accounts;
    } catch { return []; }
}

export function rememberAccount(user: RememberedUser, status: RememberedStatus, confirmedEmailChange = false) {
    if (!user?.email) return;
    const list = rememberedAccounts();
    const existing = user.id ? list.find(account => account.id === user.id) : undefined;
    const emailOwner = list.find(account => account.email === user.email);
    // An invalidated tab cannot overwrite a superseded or reassigned address.
    if (status !== 'active' && !confirmedEmailChange &&
        ((existing && existing.email !== user.email) ||
         (user.id && emailOwner?.id && emailOwner.id !== user.id))) return;
    const remaining = list.filter(account =>
        account.email !== user.email && (!user.id || account.id !== user.id),
    );
    const entry: RememberedAccount = {
        id: user.id || existing?.id,
        email: user.email,
        displayName: user.displayName || user.email,
        status,
    };
    try {
        localStorage.setItem(REMEMBERED, JSON.stringify([entry, ...remaining].slice(0, 5)));
    } catch { /* Optional metadata cannot undo a successful authentication. */ }
}

export function removeRememberedAccounts(predicate: (account: RememberedAccount) => boolean) {
    const remaining = rememberedAccounts().filter(account => !predicate(account));
    try { localStorage.setItem(REMEMBERED, JSON.stringify(remaining)); }
    catch { /* Optional remembered metadata may be unavailable. */ }
}
