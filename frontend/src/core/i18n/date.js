// Display only: timezone and locale never change server timestamps.
import { getPreferences } from '../preferences/store.js';
const formatters=new Map();
const options=Object.freeze({
  date:Object.freeze({day:'numeric',month:'short',year:'numeric'}),
  dateTime:Object.freeze({dateStyle:'medium',timeStyle:'short'}),
});
export function formatDate(value,locale,kind='dateTime',timeZone=getPreferences().resolvedTimeZone){
  if(value===null||value===undefined||value==='')return '';
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()))return '';
  const key=locale+':'+kind+':'+timeZone;
  if(!formatters.has(key))formatters.set(key,new Intl.DateTimeFormat(locale,{...(options[kind]||options.dateTime),timeZone}));
  return formatters.get(key).format(date);
}
