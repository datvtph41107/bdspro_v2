import { useResources } from '../../../core/i18n/index.js';
import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button/index.js';
import { Input, InputField } from '../../../components/ui/Input/index.js';
import { Form, FormActions } from '../../../components/ui/Form/index.js';
import styles from './Profile.module.css';
import ProfileCover from '../components/ProfileCover/index.js';
import { occupations as occupationValues, onboardingRules, profileRules } from '../../../core/validation/profile.js';
import { useFormValidation } from '../../../hooks/useFormValidation.js';


export default function Profile({page,profile,busy,saveProfile}){
  const copy=useResources('account', 'Profile');
  const {user,details:savedDetails}=profile;
  const [displayName,setDisplayName]=useState(user.displayName||'');
  const [username,setUsername]=useState(user.username||'');
  const [occupation,setOccupation]=useState(profile.occupation||'');
  const [details,setDetails]=useState(savedDetails);
  const validation=useResources('auth','validation');
  const form=useFormValidation({displayName,username,occupation,...details},page==='onboarding'?onboardingRules:profileRules);
  const error=name=>validation[form.issue(name)]||'';
  async function submit(event){
    event.preventDefault();
    if(busy||!form.validate())return;
    const result=await saveProfile({displayName,username,occupation,...(page==='profile'?{details}:{})});
    if(result.status==='completed'&&result.value){
      const canonical=result.value;
      setDisplayName(canonical.user.displayName);setUsername(canonical.user.username||'');
      setOccupation(canonical.occupation);setDetails(canonical.details);form.reset();
    }
  }
  const occupations=occupationValues.map(id=>[id,copy[id]]);
  if(page==='onboarding')return <Form noValidate onSubmit={submit} className="stack" aria-busy={busy}>
    <InputField label={copy.what_is_your_name} name="displayName" required disabled={busy} value={displayName} onChange={e=>setDisplayName(e.target.value)} error={error('displayName')} onBlur={()=>form.touch('displayName')}/>
    <InputField label={copy.username} name="username" required autoComplete="username" readOnly={Boolean(user?.username)} value={username} disabled={busy} onChange={e=>setUsername(e.target.value)} error={error('username')} onBlur={()=>form.touch('username')}/>
    <fieldset className={styles.occupation}><legend>{copy.what_best_describes_your_role}</legend><div>{occupations.map(([value,label])=><label key={value} className={occupation===value?styles.selected:''}><Input type="radio" name="occupation" value={value} checked={occupation===value} disabled={busy} onChange={()=>setOccupation(value)} required/>{label}</label>)}</div>{error('occupation')&&<p role="alert" className="error">{error('occupation')}</p>}</fieldset>
    <FormActions submitLabel={copy.continue} busy={busy}/>
  </Form>;
  const field=(key,value)=>setDetails(previous=>({...previous,[key]:value}));
  const changed=occupation!==profile.occupation || displayName.trim()!==user?.displayName || username.trim()!==user?.username || details.isPublic!==savedDetails.isPublic || details.bio!==savedDetails.bio || details.website!==savedDetails.website || details.twitterUsername!==savedDetails.twitterUsername || details.githubUsername!==savedDetails.githubUsername;
  // Occupation is retained from onboarding. It is not a public role or permission.
  return <div className={styles.profile}>
    <div className={styles.toolbar}><Button variant="outline" disabled={busy||!savedDetails.isPublic||!user?.username} onClick={()=>window.open('/u/'+encodeURIComponent(user.username),'_blank','noopener,noreferrer')}>{copy.view_your_profile}</Button></div>
    <section><h3>{copy.profile_picture_and_cover}</h3><ProfileCover name={user?.displayName||displayName||username}/></section>
    <Form noValidate className={styles.form} onSubmit={submit}>
      <section><h3>{copy.profile_details}</h3>
        <InputField label={copy.name} description={copy.your_name_as_you_d} name="displayName" required value={displayName} onChange={e=>setDisplayName(e.target.value)} disabled={busy} error={error('displayName')} onBlur={()=>form.touch('displayName')}/>
        <InputField label={copy.username} description={copy.your_username_can_be_used} name="username" required autoComplete="username" readOnly={Boolean(user?.username)} value={username} onChange={e=>setUsername(e.target.value)} disabled={busy} error={error('username')} onBlur={()=>form.touch('username')}/>
      </section>
      <section><h3>{copy.public_profile}</h3>
        <label className={styles.choice}><Input type="checkbox" checked={details.isPublic} disabled={busy} onChange={e=>field('isPublic',e.target.checked)}/><span>{copy.make_my_profile_public}<small>{copy.this_will_allow_others_to}</small></span></label>
        {!savedDetails.isPublic&&<small>{copy.save_your_public_profile_to}</small>}
      </section>
      <section><h3>{copy.tell_people_more_about_you}</h3><p>{copy.let_people_know_who_you}</p>
        <InputField as="textarea" label={<span className={styles.fieldHeading}>{copy.bio}<small>{Array.from(details.bio).length}/140</small></span>} name="bio" value={details.bio} rows={4} disabled={busy} onChange={e=>field('bio',e.target.value)} error={error('bio')} onBlur={()=>form.touch('bio')}/>
        <InputField label={copy.website} name="website" type="url" placeholder={copy.https} value={details.website} disabled={busy} onChange={e=>field('website',e.target.value)} error={error('website')} onBlur={()=>form.touch('website')}/>
        <InputField label={copy.twitter_username} name="twitterUsername" value={details.twitterUsername} disabled={busy} onChange={e=>field('twitterUsername',e.target.value)} error={error('twitterUsername')} onBlur={()=>form.touch('twitterUsername')}/>
        <InputField label={copy.github_username} name="githubUsername" value={details.githubUsername} disabled={busy} onChange={e=>field('githubUsername',e.target.value)} error={error('githubUsername')} onBlur={()=>form.touch('githubUsername')}/>
      </section>
      {!occupation&&<InputField as="select" label={copy.occupation} name="occupation" error={error('occupation')} onBlur={()=>form.touch('occupation')} required value={occupation} onChange={e=>setOccupation(e.target.value)}><option value="">{copy.select_your_role}</option>{occupations.map(([id,label])=><option key={id} value={id}>{label}</option>)}</InputField>}
      <Button type="submit" disabled={busy||!changed}>{copy.update_profile}</Button>
    </Form>
  </div>;
}
