import english from '../../../resources/lang/en.json';
import { compileResource } from './resource.js';
import { formatCopy } from './format.js';
import { defaultLocale,supportedLocale,detectLocale,readLocale,saveLocale,localeStorageKey } from './locale.js';

/** @typedef {import('./resource-types').Resources} Resources */

// English is the synchronous fallback. Load the optional overlay only on demand.
let pendingVietnamese;
const listeners=new Set(),cache=new Map();

/** @param {string} locale @param {unknown} [overlay] */
function build(locale,overlay){
  const {resources,messages}=compileResource(english,overlay);
  // compileResource visits every canonical English branch and leaf, using
  // English fallback for missing/malformed overlay values, then freezes it.
  return Object.freeze({locale,resources:/** @type {Resources} */ (resources),messages});
}
let current=build(defaultLocale);
cache.set(defaultLocale,current);
let generation=0,initialization,preference='system';
export function getLanguagePreference(){return preference}
const browserLocale=()=>detectLocale(globalThis.navigator?.languages||[]);
export function getSnapshot(){return current}
export function subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener)}
function load(locale){
  if(cache.has(locale))return cache.get(locale);
  if(locale!=='vi')throw new Error('unsupported_locale');
  return pendingVietnamese??=import('../../../resources/lang/vi.json')
    .then(({default:overlay})=>{
      const snapshot=build(locale,overlay);cache.set(locale,snapshot);return snapshot;
    }).catch(error=>{pendingVietnamese=undefined;throw error;});
}
function publish(snapshot,mode=preference){
  if(globalThis.document)document.documentElement.lang=snapshot.locale;
  if(current===snapshot&&preference===mode)return;
  current=snapshot;preference=mode;for(const listener of listeners)listener();
}
export async function changeLanguage(locale,{persist=true}={}){
  if(locale!=='system'&&!supportedLocale(locale))throw new Error('unsupported_locale');
  const ticket=++generation;
  let next;
  try {
    next=await load(locale==='system'?browserLocale():locale);
  } catch(error) {
    if(ticket!==generation)return {applied:false,persisted:false};
    throw error;
  }
  if(ticket!==generation)return {applied:false,persisted:false};
  publish(next,locale);
  return {applied:true,persisted:persist?saveLocale(locale):true};
}
export function initializeLanguage(){
  return initialization??=(async()=>{
    const locale=readLocale()||'system';
    const initialTicket=generation+1;
    try{await changeLanguage(locale,{persist:false})}
    catch{
      // A failed startup import must not replace a newer language choice.
      if(initialTicket===generation)publish(cache.get(defaultLocale),'en');
    }
    globalThis.addEventListener?.('languagechange',()=>{if(preference==='system')void changeLanguage('system',{persist:false}).catch(()=>{})});
    globalThis.addEventListener?.('storage',event=>{if(event.key===localeStorageKey||event.key===null)void changeLanguage(readLocale()||'system',{persist:false}).catch(()=>{})});
    return current;
  })();
}
export function translate(key,values,snapshot=current){
  const template=snapshot.messages[key];
  if(template===undefined)return key;
  return values?formatCopy(template,values):template;
}
