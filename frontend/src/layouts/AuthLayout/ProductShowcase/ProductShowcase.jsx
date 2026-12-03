import React from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { useResources } from '../../../core/i18n/index.js';
import { useSceneController } from './useSceneController.js';
import styles from './ProductShowcase.module.css';

function WorkspaceArtwork() {
  return <>
    <rect className={styles.soft} x="106" y="53" width="65" height="35" rx="5"/>
    <rect className={styles.tile} x="181" y="53" width="71" height="35" rx="5"/>
    <path className={styles.mutedLine} d="M116 64h35m-35 10h22m75-10h28m-28 10h17"/>
    <path className={styles.soft} d="M106 132l26-18 23 8 25-21 27 12 45-22v41Z"/>
    <path className={styles.chart} pathLength="1" d="M106 132l26-18 23 8 25-21 27 12 45-22"/>
    <g className={styles.floating}><rect className={styles.card} x="204" y="124" width="80" height="33" rx="7"/><circle className={styles.success} cx="217" cy="140" r="7"/><path className={styles.successMark} d="m214 140 2 2 4-5"/><path className={styles.mutedLine} d="M229 136h44m-44 8h32"/></g>
  </>;
}

function PropertyArtwork() {
  return <>
    <rect className={styles.soft} x="101" y="52" width="45" height="24" rx="4"/>
    <path className={styles.mutedLine} d="M107 60h31m-31 8h21m-25 20h36m-36 15h32m-32 15h36"/>
    <rect className={styles.map} x="153" y="47" width="110" height="88" rx="5"/>
    <path className={styles.road} d="M176 48l-12 86m42-86 25 86m-76-59 107-15m-108 55 108-20"/>
    <path className={styles.parcel} d="m181 85 28-8 13 24-45 9Z"/>
    <g className={styles.floating}><path className={styles.brandFill} d="M202 91c-3-5-11-12-11-20a11 11 0 0 1 22 0c0 8-8 15-11 20Z"/><circle className={styles.paper} cx="202" cy="71" r="4"/></g>
    <g className={styles.enter}><rect className={styles.card} x="205" y="126" width="80" height="31" rx="7"/><circle className={styles.brandFill} cx="217" cy="141" r="5"/><path className={styles.mutedLine} d="M229 137h44m-44 8h32"/></g>
  </>;
}

function CollaborationArtwork() {
  return <>
    <rect className={styles.brandFill} x="219" y="50" width="34" height="12" rx="3"/>
    <path className={styles.paperLine} d="M227 56h18m-9-4v8"/>
    {[0,1,2].map((row) => <g key={row} className={row===2?styles.enter:undefined}>
      <circle className={styles.soft} cx="111" cy={77+row*22} r="8"/>
      <path className={styles.mutedLine} d={`M125 ${74+row*22}h52m-52 6h36m42-3h39`}/>
    </g>)}
    <g className={styles.floating}><rect className={styles.card} x="204" y="126" width="80" height="31" rx="7"/><circle className={styles.success} cx="217" cy="141" r="7"/><path className={styles.successMark} d="m214 141 2 2 4-5"/><path className={styles.mutedLine} d="M229 137h44m-44 8h32"/></g>
  </>;
}

// One ordered catalog. Artwork is private to this layout; no domain services.
const scenes = [
  { id: 'workspace', Artwork: WorkspaceArtwork },
  { id: 'property', Artwork: PropertyArtwork },
  { id: 'collaboration', Artwork: CollaborationArtwork },
];

export default function ProductShowcase({ blocked }) {
  const copy = useResources('layout', 'ProductShowcase');
  const controller = useSceneController(scenes.length, blocked);
  const { active, playing, wantsPlay, reduced, region, select, toggle, setHovered, stop } = controller;
  const { id, Artwork } = scenes[active];
  const motion = playing && !reduced;
  return <section ref={region} aria-label={copy.label} className={styles.showcase}
    data-motion={motion?'playing':'static'}
    onPointerEnter={event=>{if(event.pointerType==='mouse')setHovered(true)}}
    onPointerLeave={()=>setHovered(false)}
    onFocusCapture={event=>{if(event.target.matches(':focus-visible')&&!event.currentTarget.contains(event.relatedTarget))stop()}}>
    <div className={styles.stage}>
      <svg key={id} className={styles.artwork} viewBox="0 0 320 170" fill="none" aria-hidden="true">
        <rect className={styles.card} x="36" y="18" width="238" height="126" rx="10"/>
        <path className={styles.divider} d="M36 40h238M91 40v104"/>
        <circle className={styles.brandFill} cx="49" cy="29" r="3"/>
        <circle className={styles.dot} cx="60" cy="29" r="3"/>
        <rect className={styles.soft} x="44" y={id==='collaboration'?96:id==='property'?72:48} width="39" height="13" rx="3"/>
        <path className={styles.mutedLine} d="M49 54h27m-27 24h24m-24 24h27m-27 24h21"/>
        <Artwork/>
      </svg>
      <div className={styles.copyStack} aria-live={wantsPlay?'off':'polite'}>
        {scenes.map(scene=><div key={scene.id} className={styles.sceneCopy} data-active={scene.id===id} aria-hidden={scene.id!==id}>
          <h3>{copy[scene.id].title}</h3>
          <p>{copy[scene.id].description}</p>
        </div>)}
      </div>
    </div>
    <small className={styles.preview}>{copy.preview}</small>
    <div className={styles.controls}>
      {scenes.map((scene,index)=><Button key={scene.id} size="icon" variant="ghost" className={styles.indicator}
        aria-label={copy[scene.id].title} aria-current={active===index?'true':undefined} onClick={()=>select(index)}>
        <span aria-hidden="true"/>
      </Button>)}
      <Button variant="ghost" size="sm" className={styles.play} onClick={toggle}>{wantsPlay?copy.pause:copy.play}</Button>
    </div>
  </section>;
}
