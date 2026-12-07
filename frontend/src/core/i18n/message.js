import { getSnapshot,translate } from './store.js';
import { requestErrorCode, requestErrorStatus } from '../http/error.ts';
// State stores message identity, never a snapshot of its translated wording.
/** @typedef {{key: string, values?: Record<string, unknown>, status?: number}} MessageDescriptor */
/** @typedef {string | MessageDescriptor} MessageValue */
/** @param {string} key @param {Record<string, unknown>} [values] @param {number} [status] @returns {MessageDescriptor} */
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

// Transport errors are classified before selecting translated feedback.
// Do not display an invented HTTP status for a browser-side timeout.
export function requestErrorMessage(error) {
  const code = requestErrorCode(error);
  return errorMessage(code, code === 'request_timeout' ? undefined : requestErrorStatus(error));
}
