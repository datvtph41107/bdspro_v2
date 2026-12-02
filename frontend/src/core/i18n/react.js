import { useSyncExternalStore } from 'react';
import { getSnapshot,subscribe,getCopy,translate } from './store.js';
export function useLocale(){return useSyncExternalStore(subscribe,getSnapshot,getSnapshot)}
export function useCopy(namespace){return getCopy(namespace,useLocale())}
export function useTranslation(namespace){
  const snapshot=useLocale();
  return {locale:snapshot.locale,t:(key,values)=>translate(namespace?namespace+'.'+key:key,values,snapshot)};
}
