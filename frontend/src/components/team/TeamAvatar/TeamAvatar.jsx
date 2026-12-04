import { formatCopy, useResources } from '../../../core/i18n/index.js';
import React from 'react';
import { Button } from '../../ui/Button/index.js';
import styles from './TeamAvatar.module.css';

const teamLogoColors=Object.freeze(['pink','orange','blue','purple','green']);
export function TeamAvatar({name,color='pink',size='md'}){
  const letter = String.fromCodePoint((name?.trim() || 'T').codePointAt(0)).toUpperCase();
  return <span aria-hidden="true" className={'team-avatar '+styles.avatar} data-color={teamLogoColors.includes(color)?color:'pink'} data-size={size}>{letter}</span>;
}
function closePalette(details) {
  details.open = false;
  details.querySelector('summary')?.focus();
}

export function LogoPicker({name,color,onChange,busy}){
  const copy=useResources($ => $.components.TeamAvatar),colors=useResources($ => $.colors);
  return <div className={'team-logo-picker '+styles.logoPicker}><TeamAvatar name={name} color={color} size="lg"/>
    <details onKeyDown={event => {
      if (event.key !== 'Escape' || !event.currentTarget.open) return;
      event.preventDefault();
      event.stopPropagation();
      closePalette(event.currentTarget);
    }}><summary aria-disabled={busy} onClick={event=>{if(busy)event.preventDefault()}}>{copy.change_logo}</summary><div className={styles.palette}>
      {teamLogoColors.map(value=><Button key={value} variant="ghost" size="icon" type="button" disabled={busy} aria-label={formatCopy(copy.logoLabel,{color:colors[value]})} aria-pressed={value===color} onClick={event => {
        const details = event.currentTarget.closest('details');
        closePalette(details);
        onChange(value);
      }}><TeamAvatar name={name} color={value} size="sm"/></Button>)}
    </div></details>
  </div>;
}
