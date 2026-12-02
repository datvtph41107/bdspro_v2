import React,{useState,useRef} from 'react';
import { Select,SettingRow } from '../../ui/index.jsx';
import { useLocale,useCopy,supportedLocales,changeLanguage } from '../../../core/i18n/index.js';
import styles from './LanguageSetting.module.css';

export default function LanguageSetting({busy=false,compact=false}){
  const {locale}=useLocale(),copy=useCopy('language');
  const [pending,setPending]=useState(false),[status,setStatus]=useState('');
  const running=useRef(false);
  async function select(next){
    if(running.current||next===locale)return;
    running.current=true;setPending(true);setStatus('');
    try{
      const result=await changeLanguage(next);
      if(result.applied)setStatus(result.persisted?'saved':'storageUnavailable');
    }catch{setStatus('loadFailed')}
    finally{running.current=false;setPending(false)}
  }
  const control=<Select aria-label={copy.label} className={styles.select} value={locale} disabled={busy||pending} onChange={e=>void select(e.target.value)}>{supportedLocales.map(item=><option key={item.id} value={item.id} lang={item.id}>{item.label}</option>)}</Select>;
  const feedback=status&&<small role={status==='loadFailed'?'alert':'status'} className={styles.feedback}>{copy[status]}</small>;
  if(compact)return <div className={styles.compact}>{control}{feedback}</div>;
  return <SettingRow title={copy.title} description={copy.description} action={control}>{feedback}</SettingRow>;
}
