// Format display dates, not timestamps sent to or stored by the server.
const formatters=new Map();
const options=Object.freeze({
  date:Object.freeze({day:'numeric',month:'short',year:'numeric'}),
  dateTime:Object.freeze({dateStyle:'medium',timeStyle:'short'}),
});
export function formatDate(value,locale,kind='dateTime'){
  if(value===null||value===undefined||value==='')return '';
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()))return '';
  const key=locale+':'+kind;
  if(!formatters.has(key))formatters.set(key,new Intl.DateTimeFormat(locale,options[kind]||options.dateTime));
  return formatters.get(key).format(date);
}
