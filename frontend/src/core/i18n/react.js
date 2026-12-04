import { useSyncExternalStore } from 'react';
import { getPreferences, subscribePreferences } from '../preferences/store.js';
import { formatDate } from './date.js';
import { getSnapshot,subscribe,translate,getLanguagePreference } from './store.js';
/** @typedef {import('./resource-types').Resources} Resources */

export function useLocale() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
// Select an existing immutable branch or leaf. Selectors must be pure and
// return stable values from the catalog, not freshly allocated objects/arrays.
/**
 * @template T
 * @param {(resources: Resources) => T} selector
 * @returns {T}
 */
export function useResources(selector) {
  const select = () => selector(getSnapshot().resources);
  return useSyncExternalStore(subscribe, select, select);
}
export function useTranslation(namespace){
  const snapshot=useLocale();
  return {locale:snapshot.locale,t:(key,values)=>translate(namespace?namespace+'.'+key:key,values,snapshot)};
}

export function useLanguagePreference(){return useSyncExternalStore(subscribe,getLanguagePreference,getLanguagePreference)}
const getResolvedTimeZone = () => getPreferences().resolvedTimeZone;
export function useDateFormatter(locale) {
  const timeZone=useSyncExternalStore(subscribePreferences,getResolvedTimeZone,getResolvedTimeZone);
  return (value,kind='dateTime')=>formatDate(value,locale,kind,timeZone);
}
