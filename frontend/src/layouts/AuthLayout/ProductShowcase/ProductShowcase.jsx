import React from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { useResources } from '../../../core/i18n/index.js';
import { useSceneController } from './useSceneController.js';
import styles from './ProductShowcase.module.css';

function ArtworkFrame({ heading, navigation, selected, children }) {
  return <>
    <rect className={styles.card} x="30" y="14" width="262" height="142" rx="10"/>
    <path className={styles.divider} d="M30 36h262M91 36v120"/>
    <circle className={styles.brandFill} cx="42" cy="25" r="3"/>
    <circle className={styles.dot} cx="52" cy="25" r="3"/>
    <text className={styles.toolbarText} x="62" y="28">{heading}</text>
    {navigation.map(({id,label}, index) => <g key={id}>
      {id === selected && <rect className={styles.soft} x="35" y={43+index*20} width="51" height="17" rx="3"/>}
      <text className={id===selected?styles.selectedText:styles.navText} x="39" y={54+index*20}>{label}</text>
    </g>)}
    {children}
  </>;
}

function Notice({ children, label, location = false }) {
  return <g className={location?styles.enter:styles.floating}>
    <rect className={styles.card} x="166" y="133" width="142" height="34" rx="7"/>
    {location?<circle className={styles.brandFill} cx="178" cy="150" r="5"/>:<>
      <circle className={styles.success} cx="178" cy="150" r="7"/>
      <path className={styles.successMark} d="m175 150 2 2 4-5"/>
    </>}
    <text className={styles.noticeText} x="190" y="147">{children}</text>
    <text className={styles.detailText} x="190" y="157">{label}</text>
  </g>;
}

function WorkspaceArtwork({ copy, labels, roles }) {
  return <ArtworkFrame heading={copy.heading} navigation={labels} selected="workspace">
    <text className={styles.headingText} x="101" y="49">{copy.panel}</text>
    <g className={styles.enter}>
      <rect className={styles.soft} x="101" y="56" width="86" height="33" rx="4"/>
      <text className={styles.detailText} x="109" y="68">{copy.personal}</text>
      <text className={styles.headingText} x="109" y="81">{copy.workspaceName}</text>
    </g>
    <g className={styles.enterLater}>
      <rect className={styles.tile} x="193" y="56" width="89" height="33" rx="4"/>
      <text className={styles.detailText} x="201" y="68">{copy.access}</text>
      <text className={styles.headingText} x="201" y="81">{roles.owner}</text>
    </g>
    <path className={styles.soft} d="M103 132l29-18 26 8 25-21 27 12 68-22v41Z"/>
    <path className={styles.chart} pathLength="1" d="M103 132l29-18 26 8 25-21 27 12 68-22"/>
    <Notice label={copy.noticeDetail}>{copy.notice}</Notice>
  </ArtworkFrame>;
}

function PropertyArtwork({ copy, labels }) {
  return <ArtworkFrame heading={copy.heading} navigation={labels} selected="property">
    <text className={styles.headingText} x="101" y="49">{copy.panel}</text>
    <rect className={styles.soft} x="101" y="56" width="58" height="25" rx="4"/>
    <text className={styles.selectedText} x="106" y="66">A-102</text>
    <text className={styles.detailText} x="106" y="76">{copy.parcel}</text>
    <text className={styles.detailText} x="106" y="94">A-103</text>
    <path className={styles.divider} d="M104 100h50"/>
    <text className={styles.detailText} x="106" y="112">B-201</text>
    <rect className={styles.map} x="165" y="55" width="117" height="78" rx="5"/>
    <path className={styles.road} d="M188 56l-12 76m39-76 25 76m-73-52 114-15m-114 50 114-20"/>
    <path className={styles.parcel} d="m192 88 28-8 13 21-45 8Z"/>
    <g className={styles.floating}><path className={styles.brandFill} d="M212 91c-3-5-11-12-11-20a11 11 0 0 1 22 0c0 8-8 15-11 20Z"/><circle className={styles.paper} cx="212" cy="71" r="4"/></g>
    <Notice location label={copy.noticeDetail}>A-102</Notice>
  </ArtworkFrame>;
}

function CollaborationArtwork({ copy, labels, roles, membersLabel }) {
  const rows = [
    { name: 'Alex', role: roles.owner, initial: 'A' },
    { name: 'Minh', role: roles.editor, initial: 'M' },
    { name: 'Linh', role: copy.pending, initial: 'L' },
  ];
  return <ArtworkFrame heading={copy.heading} navigation={labels} selected="collaboration">
    <text className={styles.headingText} x="101" y="49">{membersLabel}</text>
    <rect className={styles.brandFill} x="240" y="40" width="42" height="14" rx="3"/>
    <text className={styles.onBrandText} x="261" y="49.5" textAnchor="middle">{copy.invite}</text>
    {rows.map(({name, role, initial}, index) => <g key={name} className={index===2?styles.enterLater:undefined}>
      <circle className={styles.soft} cx="111" cy={69+index*23} r="8"/>
      <text className={styles.selectedText} x="111" y={71.5+index*23} textAnchor="middle">{initial}</text>
      <text className={styles.headingText} x="125" y={71.5+index*23}>{name}</text>
      <text className={styles.detailText} x="281" y={71.5+index*23} textAnchor="end">{role}</text>
      {index<2&&<path className={styles.divider} d={`M102 ${80+index*23}h180`}/>}
    </g>)}
    <Notice label={copy.noticeDetail}>{copy.notice}</Notice>
  </ArtworkFrame>;
}

// One catalog: add a scene here and its matching locale resources only.
const scenes = Object.freeze([
  { id: 'workspace', Artwork: WorkspaceArtwork },
  { id: 'property', Artwork: PropertyArtwork },
  { id: 'collaboration', Artwork: CollaborationArtwork },
]);

export default function ProductShowcase({ blocked }) {
  const resources = useResources();
  const copy = resources.layout.ProductShowcase;
  const { active, rotation, motion, region, progress, select, inspect } = useSceneController(scenes.length, blocked);
  const { id } = scenes[active];
  const labels = scenes.map(({id}) => ({id,label:copy[id].navigation}));
  return <section ref={region} aria-label={copy.label} className={styles.showcase} data-motion={motion}>
    <div className={styles.stage} tabIndex={rotation ? 0 : undefined} aria-label={copy.inspect}
      onPointerEnter={event=>{if(event.pointerType==='mouse')inspect(true)}}
      onPointerLeave={event=>{if(!event.currentTarget.contains(document.activeElement))inspect(false)}}
      onPointerCancel={event=>{if(!event.currentTarget.contains(document.activeElement))inspect(false)}}
      onFocus={()=>inspect(true)}
      onBlur={event=>{if(!event.currentTarget.matches(':hover'))inspect(false)}}>
      <div className={styles.artworkStack}>
        {scenes.map(({id:sceneId, Artwork})=><svg key={sceneId} className={styles.artwork}
          data-active={sceneId===id} viewBox="0 0 320 174" fill="none" aria-hidden="true">
          <Artwork copy={copy[sceneId]} labels={labels} roles={resources.roles} membersLabel={resources.teams.TeamMembers.members}/>
        </svg>)}
      </div>
      <div className={styles.copyStack} aria-live={rotation?'off':'polite'}>
        {scenes.map(scene=><div key={scene.id} className={styles.sceneCopy} data-active={scene.id===id} aria-hidden={scene.id!==id}>
          <h3>{copy[scene.id].title}</h3>
          <p>{copy[scene.id].description}</p>
        </div>)}
      </div>
    </div>
    <small className={styles.preview}>{copy.preview}</small>
    <div className={styles.controls}>
      {scenes.map((scene,index)=><Button key={scene.id} type="button" disabled={blocked} size="icon" variant="ghost" className={styles.indicator}
        aria-label={copy[scene.id].title} aria-current={active===index?'true':undefined} onClick={()=>{inspect(false);select(index)}}>
        <span className={styles.track} aria-hidden="true">
          {active===index&&<span ref={progress} className={styles.progress}/>}
        </span>
      </Button>)}
    </div>
  </section>;
}
