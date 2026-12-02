import React,{useState} from 'react';
import { Button,Input,Textarea } from '../../components/ui/index.jsx';
import { LogoPicker } from '../../components/team/TeamAvatar.jsx';
import styles from './Teams.module.css';
export default function TeamProfile({detail,busy,save,back}){
  const team=detail.workspace;
  const [name,setName]=useState(team.name),[tagline,setTagline]=useState(team.tagline||''),[color,setColor]=useState(team.logoColor||'pink');
  const owner=detail.role==='owner';
  const changed=name.trim()!==team.name||tagline.trim()!==(team.tagline||'')||color!==(team.logoColor||'pink');
  return <section className={styles.profile}>
    <header className={styles.heading}><h2>Team profile</h2><Button variant="outline" disabled={busy} onClick={back}>Back to teams</Button></header>
    <h3>Profile and cover photo</h3><div className={styles.cover}><div className={styles.coverLogo}><LogoPicker name={name} color={color} onChange={owner?setColor:()=>{}} busy={busy||!owner}/></div></div>
    <form className={styles.profileForm} onSubmit={e=>{e.preventDefault();if(owner&&changed)save({action:'update_team_profile',name:name.trim(),tagline:tagline.trim(),logoColor:color})}}>
      <h3>Profile details</h3>
      <label>Team name<small>Your team name as you'd like it to be displayed on BDSPro.</small><Input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} disabled={busy||!owner}/></label>
      <label>Tagline<span className={styles.fieldHeading}><small>Add a tagline to help users recognize you across BDSPro.</small><small>{Array.from(tagline).length}/140</small></span><Textarea maxLength={140} value={tagline} onChange={e=>setTagline(e.target.value)} disabled={busy||!owner} placeholder="Example: manage your real estate together"/></label>
      <label>Team URL<small>Use this address to access your team settings.</small><Input readOnly value={location.origin+'/workspaces/'+team.id+'/settings/profile'}/></label>
      <label>Favicon<small>Custom favicon upload is not available yet.</small><Button variant="outline" disabled>Upload</Button></label>
      {!owner&&<p>Only the team owner can edit the team profile.</p>}
      <Button type="submit" disabled={busy||!owner||!changed||!name.trim()}>Update Team Profile</Button>
    </form>
  </section>;
}
