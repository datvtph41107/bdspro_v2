// Browser presentation preferences, independent of identity and access.
const themeKey = 'bdspro.theme', zoneKey = 'bdspro.timezone';
const listeners = new Set();
const media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
export const themeModes = Object.freeze(['system','light','dark']);
const read = key => { try { return globalThis.localStorage?.getItem(key) ?? null; } catch { return null; } };
function persist(key,value) { try { if (!globalThis.localStorage) return false; localStorage.setItem(key,value); return true; } catch { return false; } }
export function validTimeZone(zone) {
  if (typeof zone !== 'string' || zone.length > 100) return false;
  if (zone === 'system') return true;
  if (!/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(zone)) return false;
  try { new Intl.DateTimeFormat('en',{timeZone:zone}); return true; } catch { return false; }
}
function systemZone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } }
function snapshot(theme,zone) { return Object.freeze({theme, colorScheme:theme==='system'?(media?.matches?'dark':'light'):theme, timezone:zone, resolvedTimeZone:zone==='system'?systemZone():zone}); }
let current = snapshot('system','system'), initialized=false;
export const getPreferences = () => current;
export function subscribePreferences(listener) { listeners.add(listener); return () => listeners.delete(listener); }
function publish(theme,zone) {
  const next=snapshot(theme,zone);
  if (globalThis.document) document.documentElement.dataset.theme=next.colorScheme;
  if (Object.keys(next).every(key=>next[key]===current[key])) return;
  current=next; for (const listener of listeners) listener();
}
function refresh(){publish(current.theme,current.timezone)}
export function initializePreferences() {
  if(initialized)return current;
  initialized=true;
  const theme=read(themeKey), zone=read(zoneKey);
  publish(themeModes.includes(theme)?theme:'system',validTimeZone(zone)?zone:'system');
  media?.addEventListener('change',refresh);
  globalThis.addEventListener?.('focus',refresh);
  globalThis.addEventListener?.('storage',event=>{
    if(event.key!==themeKey&&event.key!==zoneKey&&event.key!==null)return;
    const theme=read(themeKey),zone=read(zoneKey);
    publish(themeModes.includes(theme)?theme:'system',validTimeZone(zone)?zone:'system');
  });
  return current;
}
export function changeTheme(theme) {
  if(!themeModes.includes(theme))throw new Error('invalid_theme');
  publish(theme,current.timezone); return persist(themeKey,theme);
}
export function changeTimeZone(zone) {
  if(!validTimeZone(zone))throw new Error('invalid_timezone');
  publish(current.theme,zone); return persist(zoneKey,zone);
}
let supportedZones;
export function timeZones() {
  supportedZones??=Intl.supportedValuesOf?.('timeZone')||[];
  return [...new Set(['UTC','Asia/Ho_Chi_Minh',systemZone(),current.resolvedTimeZone,...supportedZones])].sort();
}
