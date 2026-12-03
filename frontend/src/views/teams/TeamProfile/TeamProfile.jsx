import { useResources } from '../../../core/i18n/index.js';
import React,{useState} from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Input, Textarea } from '../../../components/ui/Input/index.js';
import { LogoPicker } from '../../../components/team/TeamAvatar/index.js';
import styles from './TeamProfile.module.css';
export default function TeamProfile({detail,busy,save,back}){
  const copy=useResources('teams', 'TeamProfile');
  const team=detail.workspace;
  const [name,setName]=useState(team.name),[tagline,setTagline]=useState(team.tagline||''),[color,setColor]=useState(team.logoColor||'pink');
  const owner=detail.role==='owner';
  const changed=name.trim()!==team.name||tagline.trim()!==(team.tagline||'')||color!==(team.logoColor||'pink');
  return <section className={styles.profile}>
    <header className={styles.heading}><h2>{copy.team_profile}</h2><Button variant="outline" disabled={busy} onClick={back}>{copy.back_to_teams}</Button></header>
    <h3>{copy.profile_and_cover_photo}</h3><div className={styles.cover}><div className={styles.coverLogo}><LogoPicker name={name} color={color} onChange={setColor} busy={busy||!owner}/></div></div>
    <form className={styles.profileForm} onSubmit={e=>{e.preventDefault();if(!busy&&owner&&changed&&name.trim())save({action:'update_team_profile',name:name.trim(),tagline:tagline.trim(),logoColor:color})}}>
      <h3>{copy.profile_details}</h3>
      <label>{copy.team_name}<small>{copy.your_team_name_as_you}</small><Input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} disabled={busy||!owner}/></label>
      <label>{copy.tagline}<span className={styles.fieldHeading}><small>{copy.add_a_tagline_to_help}</small><small>{Array.from(tagline).length}/140</small></span><Textarea maxLength={140} value={tagline} onChange={e=>setTagline(e.target.value)} disabled={busy||!owner} placeholder={copy.example_manage_your_real_estate}/></label>
      <label>{copy.team_url}<small>{copy.use_this_address_to_access}</small><Input readOnly value={location.origin+'/workspaces/'+team.id+'/settings/profile'}/></label>
      <label>{copy.favicon}<small>{copy.custom_favicon_upload_is_not}</small><Button variant="outline" disabled>{copy.upload}</Button></label>
      {!owner&&<p>{copy.only_the_team_owner_can}</p>}
      <Button type="submit" disabled={busy||!owner||!changed||!name.trim()}>{copy.update_team_profile}</Button>
    </form>
  </section>;
}
