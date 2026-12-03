import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Input, Textarea } from '../../../components/ui/Input/index.js';
import { Select } from '../../../components/ui/Select/index.js';
import { Form } from '../../../components/ui/Form/index.js';
import styles from './Profile.module.css';
import ProfileCover from '../components/ProfileCover/index.js';


export default function Profile({page,profile,busy,saveProfile}){
  const copy=useResources('account', 'Profile');
  const {user,details:savedDetails}=profile;
  const [displayName,setDisplayName]=useState(user.displayName||'');
  const [username,setUsername]=useState(user.username||'');
  const [occupation,setOccupation]=useState(profile.occupation||'');
  const [details,setDetails]=useState(savedDetails);
  async function submit(event){
    event.preventDefault();
    if(busy||!displayName.trim()||!occupation)return;
    const result=await saveProfile({displayName,username,occupation,...(page==='profile'?{details}:{})});
    if(result.status==='completed'&&result.value){
      const canonical=result.value;
      setDisplayName(canonical.user.displayName);setUsername(canonical.user.username||'');
      setOccupation(canonical.occupation);setDetails(canonical.details);
    }
  }
  const occupations=['broker','investor','property_owner','buyer_renter','business','student','other'].map(id=>[id,copy[id]]);
  if(page==='onboarding')return <Form submit={submit} busy={busy} disabled={!occupation||!displayName.trim()} action={copy.continue}>
    <label>{copy.what_is_your_name}<Input name="display-name" required maxLength={100} disabled={busy} value={displayName} onChange={e=>setDisplayName(e.target.value)}/></label>
    <label>{copy.username}<Input name="profile-username" required maxLength={32} minLength={3} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,31}" autoComplete="username" readOnly={Boolean(user?.username)} value={username} disabled={busy} onChange={e=>setUsername(e.target.value)}/></label>
    <fieldset className={styles.occupation}><legend>{copy.what_best_describes_your_role}</legend><div>{occupations.map(([value,label])=><label key={value} className={occupation===value?styles.selected:''}><Input type="radio" name="occupation" value={value} checked={occupation===value} disabled={busy} onChange={()=>setOccupation(value)} required/>{label}</label>)}</div></fieldset>
  </Form>;
  const field=(key,value)=>setDetails(previous=>({...previous,[key]:value}));
  const changed=occupation!==profile.occupation || displayName.trim()!==user?.displayName || username.trim()!==user?.username || details.isPublic!==savedDetails.isPublic || details.bio!==savedDetails.bio || details.website!==savedDetails.website || details.twitterUsername!==savedDetails.twitterUsername || details.githubUsername!==savedDetails.githubUsername;
  // Occupation is retained from onboarding. It is not a public role or permission.
  return <div className={styles.profile}>
    <div className={styles.toolbar}><Button variant="outline" disabled={busy||!savedDetails.isPublic||!user?.username} onClick={()=>window.open('/u/'+encodeURIComponent(user.username),'_blank','noopener,noreferrer')}>{copy.view_your_profile}</Button></div>
    <section><h3>{copy.profile_picture_and_cover}</h3><ProfileCover name={user?.displayName||displayName||username}/></section>
    <form className={styles.form} onSubmit={submit}>
      <section><h3>{copy.profile_details}</h3>
        <label>{copy.name}<small>{copy.your_name_as_you_d}</small><Input name="display-name" required maxLength={100} value={displayName} onChange={e=>setDisplayName(e.target.value)} disabled={busy}/></label>
        <label>{copy.username}<small>{copy.your_username_can_be_used}</small><Input required name="profile-username" maxLength={32} minLength={3} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,31}" autoComplete="username" readOnly={Boolean(user?.username)} value={username} onChange={e=>setUsername(e.target.value)} disabled={busy}/></label>
      </section>
      <section><h3>{copy.public_profile}</h3>
        <label className={styles.choice}><Input type="checkbox" checked={details.isPublic} disabled={busy} onChange={e=>field('isPublic',e.target.checked)}/><span>{copy.make_my_profile_public}<small>{copy.this_will_allow_others_to}</small></span></label>
        {!savedDetails.isPublic&&<small>{copy.save_your_public_profile_to}</small>}
      </section>
      <section><h3>{copy.tell_people_more_about_you}</h3><p>{copy.let_people_know_who_you}</p>
        <label><span className={styles.fieldHeading}>{copy.bio}<small>{Array.from(details.bio).length}/140</small></span><Textarea value={details.bio} maxLength={140} rows={4} disabled={busy} onChange={e=>field('bio',e.target.value)}/></label>
        <label>{copy.website}<Input type="url" placeholder={copy.https} value={details.website} maxLength={2048} disabled={busy} onChange={e=>field('website',e.target.value)}/></label>
        <label>{copy.twitter_username}<Input value={details.twitterUsername} maxLength={15} pattern="[A-Za-z0-9_]{1,15}" disabled={busy} onChange={e=>field('twitterUsername',e.target.value)}/></label>
        <label>{copy.github_username}<Input value={details.githubUsername} maxLength={39} pattern="[A-Za-z0-9\\-]{1,39}" disabled={busy} onChange={e=>field('githubUsername',e.target.value)}/></label>
      </section>
      {!occupation&&<label>{copy.occupation}<Select required value={occupation} onChange={e=>setOccupation(e.target.value)}><option value="">{copy.select_your_role}</option>{occupations.map(([id,label])=><option key={id} value={id}>{label}</option>)}</Select></label>}
      <Button type="submit" disabled={busy||!occupation||!displayName.trim()||!changed}>{copy.update_profile}</Button>
    </form>
  </div>;
}
