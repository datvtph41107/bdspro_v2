const REMEMBERED = 'bdspro.local.remembered';

export function rememberedAccounts() {
  try {
    const list = JSON.parse(localStorage.getItem(REMEMBERED) || '[]');
    return Array.isArray(list) ? list.filter(a => typeof a.email === 'string' && typeof a.displayName === 'string').slice(0, 5) : [];
  } catch { return []; }
}

export function rememberAccount(user, status, confirmedEmailChange = false) {
  if (!user?.email) return;
  const list = rememberedAccounts();
  const existing = user.id && list.find(a => a.id === user.id);
  const emailOwner = list.find(a => a.email === user.email);
  // An invalidated tab cannot restore a superseded address or overwrite
  // the remembered identity of a different account using the old address.
  if (status !== 'active' && !confirmedEmailChange &&
      ((existing && existing.email !== user.email) ||
       (user.id && emailOwner?.id && emailOwner.id !== user.id))) return;
  const remaining = list.filter(a => a.email !== user.email && (!user.id || a.id !== user.id));
  localStorage.setItem(REMEMBERED, JSON.stringify([{ id: user.id || existing?.id, email: user.email, displayName: user.displayName || user.email, status }, ...remaining].slice(0, 5)));
}

export function removeRememberedAccounts(predicate) {
  localStorage.setItem(REMEMBERED, JSON.stringify(rememberedAccounts().filter(account => !predicate(account))));
}
