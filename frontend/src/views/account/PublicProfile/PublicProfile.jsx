import { Anchor } from '../../../components/ui/Anchor/index.js';
import { useResources } from '../../../core/i18n/index.js';
import React,{useEffect,useState} from 'react';
import { readPublicProfile } from '../../../services/publicProfileService.js';
import { Button } from '../../../components/ui/Button/index.js';
import ProfileCover from '../components/ProfileCover/index.js';
import styles from './PublicProfile.module.css';
function safeWebsite(value){try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:''}catch{return ''}}
export default function PublicProfile({username}){
  const resources=useResources(),copy=resources.account.PublicProfile;
  const [revision,setRevision]=useState(0);
  const [profile,setProfile]=useState(null),[error,setError]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    setProfile(null);setError('');
    readPublicProfile(username,{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)setProfile(data)}).catch(err=>{if(!controller.signal.aborted)setError(err.status===404?'profile_not_found_or_private':'could_not_load_profile')});
    return()=>controller.abort();
  },[username,revision]);
  useEffect(()=>{document.title=copy.title+' | BDSPro'},[copy.title]);
  const website=profile&&safeWebsite(profile.website);
  return <main className={styles.page}><header><Anchor href="/">{copy.bdspro}</Anchor></header><article>
    {error?<div role="alert"><p>{copy[error]}</p>{error==='could_not_load_profile'&&<Button variant="secondary" onClick={()=>setRevision(value=>value+1)}>{resources.common.retry}</Button>}</div>:!profile?<p role="status">{copy.loading_profile}</p>:<>
      <ProfileCover name={profile.displayName}/><h1>{profile.displayName}</h1><p>@{profile.username}</p>
      {profile.bio&&<p className={styles.bio}>{profile.bio}</p>}
      <div className={styles.links}>{website&&<Anchor href={website} target="_blank" rel="noopener noreferrer nofollow">{copy.website}</Anchor>}{profile.twitterUsername&&<Anchor href={'https://x.com/'+encodeURIComponent(profile.twitterUsername)} target="_blank" rel="noopener noreferrer nofollow">{copy.twitter}</Anchor>}{profile.githubUsername&&<Anchor href={'https://github.com/'+encodeURIComponent(profile.githubUsername)} target="_blank" rel="noopener noreferrer nofollow">{copy.github}</Anchor>}</div>
    </>}
  </article></main>;
}
