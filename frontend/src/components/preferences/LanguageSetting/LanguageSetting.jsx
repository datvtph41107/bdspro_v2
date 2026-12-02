import React,{useState,useRef} from 'react';
import { Select,SettingRow } from '../../ui/index.jsx';
import { useLocale,useLanguagePreference,useResources,supportedLocales,changeLanguage } from '../../../core/i18n/index.js';
import styles from './LanguageSetting.module.css';

export default function LanguageSetting({busy=false,compact=false}){
  const {locale}=useLocale(),preference=useLanguagePreference(),copy=useResources().language;
  const [pending,setPending]=useState(false),[status,setStatus]=useState('');
  const running=useRef(false);
  async function select(next){
    if(running.current||next===preference)return;
    running.current=true;setPending(true);setStatus('');
    try{
      const result=await changeLanguage(next);
      if(result.applied)setStatus(result.persisted?'saved':'storageUnavailable');
    }catch{setStatus('loadFailed')}
    finally{running.current=false;setPending(false)}
  }
  const control=<Select aria-label={copy.label} className={styles.select} value={preference} disabled={busy||pending} onChange={e=>void select(e.target.value)}><option value="system">{copy.system} ({supportedLocales.find(item=>item.id===locale)?.label})</option>{supportedLocales.map(item=><option key={item.id} value={item.id} lang={item.id}>{item.label}</option>)}</Select>;
  const feedback=status&&<small role={status==='loadFailed'?'alert':'status'} className={styles.feedback}>{copy[status]}</small>;
  if(compact)return <div className={styles.compact}>{control}{feedback}</div>;
  return <SettingRow title={copy.title} description={copy.description} action={control}>{feedback}</SettingRow>;
}
