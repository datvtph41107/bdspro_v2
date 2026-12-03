import { useSyncExternalStore } from 'react';
import { usePreferences } from '../preferences/react.js';
import { formatDate } from './date.js';
import { getSnapshot,subscribe,translate,getLanguagePreference } from './store.js';
/** @returns {ReturnType<typeof getSnapshot> & {resources: import('./resource-types.js').Resources}} */
export function useLocale(){return /** @type {ReturnType<typeof getSnapshot> & {resources: import('./resource-types.js').Resources}} */ (useSyncExternalStore(subscribe,getSnapshot,getSnapshot))}
/** @typedef {import('./resource-types.js').Resources} Resources */
/** @returns {Resources} */
export function useResources(){return /** @type {Resources} */ (useLocale().resources)}
export function useCopy(namespace, section) {
  const select = () => section === undefined ? getSnapshot().resources[namespace] : getSnapshot().resources[namespace][section];
  return useSyncExternalStore(subscribe, select, select);
}
export function useTranslation(namespace){
  const snapshot=useLocale();
  return {locale:snapshot.locale,t:(key,values)=>translate(namespace?namespace+'.'+key:key,values,snapshot)};
}

export function useLanguagePreference(){return useSyncExternalStore(subscribe,getLanguagePreference,getLanguagePreference)}
export function useDateFormatter(locale){const {resolvedTimeZone}=usePreferences();return (value,kind='dateTime')=>formatDate(value,locale,kind,resolvedTimeZone)}
