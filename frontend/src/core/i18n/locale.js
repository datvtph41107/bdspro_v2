export const defaultLocale='en';
export const supportedLocales=Object.freeze([{id:'en',label:'English'},{id:'vi',label:'Tiếng Việt'}].map(Object.freeze));
export function supportedLocale(value){return supportedLocales.some(item=>item.id===value)}
export function detectLocale(languages=[]){
  for(const value of languages){const base=String(value).toLowerCase().split('-')[0];if(supportedLocale(base))return base}
  return defaultLocale;
}
export const localeStorageKey='bdspro.language';
export function readLocale(){try{const value=globalThis.localStorage?.getItem(localeStorageKey);return value==='system'||supportedLocale(value)?value:null}catch{return null}}
export function saveLocale(locale){if(locale!=='system'&&!supportedLocale(locale))return false;try{if(!globalThis.localStorage)return false;globalThis.localStorage.setItem(localeStorageKey,locale);return true}catch{return false}}
