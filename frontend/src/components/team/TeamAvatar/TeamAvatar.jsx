import { formatCopy, useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../ui/Button/index.js';
import styles from './TeamAvatar.module.css';

export const teamLogoColors=Object.freeze(['pink','orange','blue','purple','green']);
export function TeamAvatar({name,color='pink',size='md',large=false}){
  const letter=(name?.trim()[0]||'T').toUpperCase();
  return <span aria-hidden="true" className={'team-avatar '+styles.avatar} data-color={teamLogoColors.includes(color)?color:'pink'} data-size={large?'lg':size}>{letter}</span>;
}
export function LogoPicker({name,color,onChange,busy}){
  const resources=useResources(),copy=resources.components.TeamAvatar,colors=resources.colors;
  return <div className={'team-logo-picker '+styles.logoPicker}><TeamAvatar name={name} color={color} size="lg"/>
    <details onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus()}}}><summary aria-disabled={busy} onClick={event=>{if(busy)event.preventDefault()}}>{copy.change_logo}</summary><div className={styles.palette}>
      {teamLogoColors.map(value=><Button key={value} variant="ghost" size="icon" type="button" disabled={busy} aria-label={formatCopy(copy.logoLabel,{color:colors[value]})} aria-pressed={value===color} onClick={e=>{onChange(value);e.currentTarget.closest('details').open=false}}><TeamAvatar name={name} color={value} size="sm"/></Button>)}
    </div></details>
  </div>;
}
