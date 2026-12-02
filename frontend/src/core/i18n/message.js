import { getSnapshot,translate } from './store.js';
// State stores message identity, never a snapshot of its translated wording.
export function message(key,values,status){return {key,values,status}}
export function errorMessage(code,status){
  const key='errors.'+String(code||'network_error');
  return message(Object.hasOwn(getSnapshot().messages,key)?key:'errors.generic',undefined,Number.isInteger(status)?status:undefined);
}
export function renderMessage(value,snapshot=getSnapshot()){
  if(!value)return '';
  const descriptor=typeof value==='string'?errorMessage(value):value;
  const result=translate(descriptor.key,descriptor.values,snapshot);
  return descriptor.status?result+' ('+descriptor.status+')':result;
}
