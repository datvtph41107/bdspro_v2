import { useSyncExternalStore } from 'react';
import { getSnapshot,subscribe,getCopy,translate,getLanguagePreference } from './store.js';
export function useLocale(){return useSyncExternalStore(subscribe,getSnapshot,getSnapshot)}
export function useCopy(namespace){return getCopy(namespace,useLocale())}
export function useTranslation(namespace){
  const snapshot=useLocale();
  return {locale:snapshot.locale,t:(key,values)=>translate(namespace?namespace+'.'+key:key,values,snapshot)};
}

import { usePreferences } from '../preferences/react.js';
import { formatDate } from './date.js';
export function useLanguagePreference(){return useSyncExternalStore(subscribe,getLanguagePreference,getLanguagePreference)}
export function useDateFormatter(){const {locale}=useLocale();const {resolvedTimeZone}=usePreferences();return (value,kind='dateTime')=>formatDate(value,locale,kind,resolvedTimeZone)}
