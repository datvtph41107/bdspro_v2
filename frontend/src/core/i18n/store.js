import english from '../../../resources/lang/en.json' with {type:'json'};
import vietnamese from '../../../resources/lang/vi.json' with {type:'json'};
import { compileResource } from './resource.js';
import { formatCopy } from './format.js';
import { defaultLocale,supportedLocale,detectLocale,readLocale,saveLocale } from './locale.js';

// Vite transforms both static JSON imports into JavaScript modules.
const overlays={en:english,vi:vietnamese};
const listeners=new Set(),cache=new Map();

function build(locale,overlay){
  return Object.freeze({locale,...compileResource(english,overlay)});
}
let current=build(defaultLocale,english);
cache.set(defaultLocale,current);
let generation=0,initialization,preference='system';
export function getLanguagePreference(){return preference}
const browserLocale=()=>detectLocale(globalThis.navigator?.languages||[]);
export function getSnapshot(){return current}
export function subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener)}
function load(locale){
  if(!cache.has(locale))cache.set(locale,build(locale,overlays[locale]));
  return cache.get(locale);
}
function publish(snapshot,mode=preference){
  if(globalThis.document)document.documentElement.lang=snapshot.locale;
  if(current===snapshot&&preference===mode)return;
  current=snapshot;preference=mode;for(const listener of listeners)listener();
}
export async function changeLanguage(locale,{persist=true}={}){
  if(locale!=='system'&&!supportedLocale(locale))throw new Error('unsupported_locale');
  const ticket=++generation;
  const next=await load(locale==='system'?browserLocale():locale);
  if(ticket!==generation)return {applied:false,persisted:false};
  publish(next,locale);
  return {applied:true,persisted:persist?saveLocale(locale):true};
}
export function initializeLanguage(){
  return initialization??=(async()=>{
    const locale=readLocale()||'system';
    try{await changeLanguage(locale,{persist:false})}
    catch{publish(cache.get(defaultLocale),'en')}
    globalThis.addEventListener?.('languagechange',()=>{if(preference==='system')void changeLanguage('system',{persist:false}).catch(()=>{})});
    globalThis.addEventListener?.('storage',event=>{if(event.key==='bdspro.language'||event.key===null)void changeLanguage(readLocale()||'system',{persist:false}).catch(()=>{})});
    return current;
  })();
}
export function translate(key,values,snapshot=current){
  const template=snapshot.messages[key];
  if(template===undefined)return key;
  return values?formatCopy(template,values):template;
}
