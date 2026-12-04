import React,{useState} from 'react';
import { Select } from '../../ui/Select/index.js';
import { SettingRow } from '../../ui/Settings/index.js';
import { useResources } from '../../../core/i18n/index.js';
import { usePreferences,changeTheme,changeTimeZone,timeZones,themeModes } from '../../../core/preferences/index.js';
import styles from './RegionalSettings.module.css';

export default function RegionalSettings({busy=false}){
  const copy=useResources($ => $.preferences), preferences=usePreferences();
  const [feedback,setFeedback]=useState('');
  function update(fn,value){setFeedback(fn(value)?'saved':'storageUnavailable')}
  return <>
    <SettingRow title={copy.appearance} description={copy.appearanceDescription} action={
      <Select className={styles.select} aria-label={copy.appearance} disabled={busy} value={preferences.theme} onChange={e=>update(changeTheme,e.target.value)}>
        {themeModes.map(mode=><option key={mode} value={mode}>{copy[mode]}</option>)}
      </Select>}/>
    <SettingRow title={copy.timezone} description={copy.timezoneDescription} action={
      <Select className={styles.select} aria-label={copy.timezone} disabled={busy} value={preferences.timezone} onChange={e=>update(changeTimeZone,e.target.value)}>
        <option value="system">{copy.system} ({preferences.timezone==='system'?preferences.resolvedTimeZone:copy.device})</option>
        {timeZones().map(zone=><option key={zone} value={zone}>{zone}</option>)}
      </Select>}>{feedback&&<small role="status">{copy[feedback]}</small>}</SettingRow>
  </>;
}
