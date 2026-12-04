import { useSyncExternalStore } from 'react';
import { getPreferences, subscribePreferences } from '../preferences/store.js';
import { formatDate } from './date.js';
import { getSnapshot,subscribe,translate,getLanguagePreference } from './store.js';
/** @typedef {import('./store.js').Resources} Resources */
/** @typedef {ReturnType<typeof getSnapshot> & {resources: Resources}} LocaleSnapshot */

/** @returns {LocaleSnapshot} */
export function useLocale() {
  return /** @type {LocaleSnapshot} */ (useSyncExternalStore(subscribe, getSnapshot, getSnapshot));
}
// Select the exact existing namespace/section. The JSON catalog itself
// supplies IDE completion; no separate hand-maintained resource type file.
// Whole-tree callers should use useLocale only when they also need its
// locale/message snapshot (e.g. rendering a stored error descriptor).
/**
 * @overload
 * @returns {Resources}
 */
/**
 * @template {keyof Resources} N
 * @overload
 * @param {N} namespace
 * @returns {Resources[N]}
 */
/**
 * @template {keyof Resources} N
 * @template {keyof Resources[N]} S
 * @overload
 * @param {N} namespace
 * @param {S} section
 * @returns {Resources[N][S]}
 */
/** @param {string} [namespace] @param {string} [section] */
export function useResources(namespace, section) {
  const select = () => {
    const resources = getSnapshot().resources;
    if (namespace === undefined) return resources;
    return section === undefined ? resources[namespace] : resources[namespace][section];
  };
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
