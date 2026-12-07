import React,{useState,useRef} from 'react';
import { Button } from '../../ui/Button/index.js';
import { Select } from '../../ui/Select/index.js';
import { SettingRow } from '../../ui/Settings/index.js';
import { useLocale, useLanguagePreference, supportedLocales, changeLanguage } from '../../../core/i18n/index.js';
import styles from './LanguageSetting.module.css';
import { useMountedRef } from '../../../hooks/useMountedRef.ts';

export default function LanguageSetting({busy=false,compact=false}){
  const {locale,resources}=useLocale(),preference=useLanguagePreference(),copy=resources.language;
  const [pending,setPending]=useState(false),[status,setStatus]=useState('');
  const running=useRef(false), mounted=useMountedRef();
  async function select(next){
    if(!mounted.current||running.current||next===preference)return;
    running.current=true;setPending(true);setStatus('');
    try{
      const result=await changeLanguage(next);
      if(mounted.current&&result.applied)setStatus(result.persisted?'saved':'storageUnavailable');
    }catch{if(mounted.current)setStatus('loadFailed')}
    finally{running.current=false;if(mounted.current)setPending(false)}
  }
  const control=<Select aria-label={copy.label} value={preference} disabled={busy||pending} onChange={e=>void select(e.target.value)}><option value="system">{copy.system} ({supportedLocales.find(item=>item.id===locale)?.label})</option>{supportedLocales.map(item=><option key={item.id} value={item.id} lang={item.id}>{item.label}</option>)}</Select>;
  const feedback=status&&<small role={status==='loadFailed'?'alert':'status'} className={styles.feedback}>{copy[status]}</small>;
  if(compact)return <div className={styles.compact}><div className={styles.languages} role="group" aria-label={copy.label}>{supportedLocales.map(item=><Button key={item.id} variant="link" lang={item.id} disabled={busy||pending} aria-pressed={item.id===locale} onClick={()=>void select(item.id)}>{item.label}</Button>)}</div>{status&&status!=='saved'&&feedback}</div>;
  return <SettingRow title={copy.title} description={copy.description} action={control}>{feedback}</SettingRow>;
}
