import english from '../../../resources/lang/en.json' with {type:'json'};
import aliases from '../../../resources/lang/aliases.json' with {type:'json'};
import { formatCopy } from './format.js';
import { defaultLocale,supportedLocale,detectLocale,readLocale,saveLocale } from './locale.js';

const loaders={vi:()=>import('../../../resources/lang/vi.json',{with:{type:'json'}}).then(module=>module.default)};
const listeners=new Set(),cache=new Map(),pending=new Map();
const own=(obj,key)=>Object.hasOwn(obj,key);
function build(locale,overlay){
  const messages=Object.create(null),groups=Object.create(null);
  for(const [key,value] of Object.entries(english)){
    messages[key]=own(overlay,key)&&typeof overlay[key]==='string'?overlay[key]:value;
  }
  for(const [key,ref] of Object.entries(aliases))messages[key]=messages[ref];
  for(const [key,value] of Object.entries(messages)){
    const split=key.lastIndexOf('.'),ns=key.slice(0,split),name=key.slice(split+1);
    (groups[ns]??=Object.create(null))[name]=value;
  }
  for(const group of Object.values(groups))Object.freeze(group);
  return Object.freeze({locale,messages:Object.freeze(messages),groups:Object.freeze(groups)});
}
let current=build(defaultLocale,english);
cache.set(defaultLocale,current);
let generation=0,initialization,preference='system';
export function getLanguagePreference(){return preference}
const browserLocale=()=>detectLocale(globalThis.navigator?.languages||[]);
export function getSnapshot(){return current}
export function subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener)}
function load(locale){
  if(cache.has(locale))return Promise.resolve(cache.get(locale));
  if(!pending.has(locale)){
    const promise=loaders[locale]().then(data=>{const value=build(locale,data);cache.set(locale,value);return value}).finally(()=>pending.delete(locale));
    pending.set(locale,promise);
  }
  return pending.get(locale);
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
    catch{publish(cache.get(defaultLocale),locale)}
    globalThis.addEventListener?.('languagechange',()=>{if(preference==='system')void changeLanguage('system',{persist:false}).catch(()=>{})});
    globalThis.addEventListener?.('storage',event=>{if(event.key==='bdspro.language'||event.key===null)void changeLanguage(readLocale()||'system',{persist:false}).catch(()=>{})});
    return current;
  })();
}
export function getCopy(ns,snapshot=current){return snapshot.groups[ns]??Object.freeze({})}
export function translate(key,values,snapshot=current){
  const template=snapshot.messages[key];
  if(template===undefined)return key;
  return values?formatCopy(template,values):template;
}
// Compatibility for the legacy config/messages entry point only.
export function namespace(ns){
  const result={};for(const key of Object.keys(getCopy(ns)))Object.defineProperty(result,key,{enumerable:true,get:()=>getCopy(ns)[key]});
  return Object.freeze(result);
}
export const routeHeadings=Object.freeze(Object.fromEntries(Object.keys(english).filter(key=>key.startsWith('routes.')&&key.endsWith('.title')).map(key=>{
  const id=key.slice(7,-6);
  const pair=[];for(const [i,field] of ['title','subtitle'].entries())Object.defineProperty(pair,i,{enumerable:true,get:()=>translate('routes.'+id+'.'+field)});
  return [id,Object.freeze(pair)];
})));
