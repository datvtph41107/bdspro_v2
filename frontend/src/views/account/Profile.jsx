import React from 'react';
import { Button, Input, Select, Textarea, Form } from '../../components/ui/index.jsx';
import styles from './Profile.module.css';
import ProfileCover from './components/ProfileCover.jsx';

const occupations = [['broker','Real estate broker'],['investor','Investor'],['property_owner','Property owner'],['buyer_renter','Buyer / Renter'],['business','Real estate business'],['student','Student / Educator'],['other','Other']];

export default function Profile({page,user,displayName,setDisplayName,username,setUsername,occupation,setOccupation,details,setDetails,savedDetails,busy,submit}){
  if(page==='onboarding')return <Form submit={submit} busy={busy} disabled={!occupation} action="Continue">
    <label>What is your name?<Input required maxLength={100} value={displayName} onChange={e=>setDisplayName(e.target.value)}/></label>
    <label>Username<Input name="profile-username" required maxLength={32} minLength={3} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,31}" autoComplete="username" readOnly={Boolean(user?.username)} value={username} onChange={e=>setUsername(e.target.value)}/></label>
    <fieldset className="occupation"><legend>What best describes your role?</legend><div>{occupations.map(([value,label])=><label key={value} className={occupation===value?'selected':''}><Input type="radio" name="occupation" value={value} checked={occupation===value} onChange={()=>setOccupation(value)} required/>{label}</label>)}</div></fieldset>
  </Form>;
  const field=(key,value)=>setDetails(previous=>({...previous,[key]:value}));
  const changed=displayName.trim()!==user?.displayName || username.trim()!==user?.username || JSON.stringify(details)!==JSON.stringify(savedDetails);
  // Occupation is retained from onboarding. It is not a public role or permission.
  return <div className={styles.profile}>
    <div className={styles.toolbar}><Button variant="outline" disabled={busy||!savedDetails.isPublic||!user?.username} onClick={()=>window.open('/u/'+encodeURIComponent(user.username),'_blank','noopener,noreferrer')}>View your profile</Button></div>
    <section><h3>Profile picture and cover</h3><ProfileCover name={user?.displayName||displayName||username}/></section>
    <form className={styles.form} onSubmit={submit}>
      <section><h3>Profile details</h3>
        <label>Name<small>Your name as you'd like it to be displayed on BDSPro.</small><Input required maxLength={100} value={displayName} onChange={e=>setDisplayName(e.target.value)} disabled={busy}/></label>
        <label>Username<small>Your username can be used to sign in and to identify you.</small><Input required name="profile-username" maxLength={32} minLength={3} pattern="[A-Za-z0-9][A-Za-z0-9_]{2,31}" autoComplete="username" readOnly={Boolean(user?.username)} value={username} onChange={e=>setUsername(e.target.value)} disabled={busy}/></label>
      </section>
      <section><h3>Public profile</h3>
        <label className={styles.choice}><Input type="checkbox" checked={details.isPublic} disabled={busy} onChange={e=>field('isPublic',e.target.checked)}/><span>Make my profile public<small>This will allow others to discover your name, username, bio and links on BDSPro. Email and account information remain private.</small></span></label>
        {!savedDetails.isPublic&&<small>Save your public profile to enable View your profile.</small>}
      </section>
      <section><h3>Tell people more about you</h3><p>Let people know who you are and where to find you on other corners of the internet.</p>
        <label><span className={styles.fieldHeading}>Bio<small>{Array.from(details.bio).length}/140</small></span><Textarea value={details.bio} maxLength={140} rows={4} disabled={busy} onChange={e=>field('bio',e.target.value)}/></label>
        <label>Website<Input type="url" placeholder="https://" value={details.website} maxLength={2048} disabled={busy} onChange={e=>field('website',e.target.value)}/></label>
        <label>Twitter username<Input value={details.twitterUsername} maxLength={15} pattern="[A-Za-z0-9_]{1,15}" disabled={busy} onChange={e=>field('twitterUsername',e.target.value)}/></label>
        <label>GitHub username<Input value={details.githubUsername} maxLength={39} pattern="[A-Za-z0-9\\-]{1,39}" disabled={busy} onChange={e=>field('githubUsername',e.target.value)}/></label>
      </section>
      {!occupation&&<label>Occupation<Select required value={occupation} onChange={e=>setOccupation(e.target.value)}><option value="">Select your role</option>{occupations.map(([id,label])=><option key={id} value={id}>{label}</option>)}</Select></label>}
      <Button type="submit" disabled={busy||!occupation||!changed}>Update Profile</Button>
    </form>
  </div>;
}
