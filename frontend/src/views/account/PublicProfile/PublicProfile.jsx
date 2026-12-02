import { publicProfileCopy as copy } from '../../../content/account/PublicProfile.js';
import React,{useEffect,useState} from 'react';
import { accountService } from '../../../services/accountService.js';
import ProfileCover from '../components/ProfileCover/index.js';
import styles from './PublicProfile.module.css';
function safeWebsite(value){try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:''}catch{return ''}}
export default function PublicProfile({username}){
  const [profile,setProfile]=useState(null),[error,setError]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    document.title='Public profile | BDSPro';
    accountService.publicProfile(username,{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)setProfile(data)}).catch(err=>{if(!controller.signal.aborted)setError(err.status===404?copy.profile_not_found_or_private:copy.could_not_load_profile)});
    return()=>controller.abort();
  },[username]);
  const website=profile&&safeWebsite(profile.website);
  return <main className={styles.page}><header><a href="/">{copy.bdspro}</a></header><article>
    {error?<p role="status">{error}</p>{copy.profile}<p role="status">{copy.loading_profile}</p>:<>
      <ProfileCover name={profile.displayName}/><h1>{profile.displayName}</h1><p>@{profile.username}</p>
      {profile.bio&&<p className={styles.bio}>{profile.bio}</p>}
      <div className={styles.links}>{website&&<a href={website} target="_blank" rel="noopener noreferrer nofollow">{copy.website}</a>}{profile.twitterUsername&&<a href={'https://x.com/'+encodeURIComponent(profile.twitterUsername)} target="_blank" rel="noopener noreferrer nofollow">{copy.twitter}</a>}{profile.githubUsername&&<a href={'https://github.com/'+encodeURIComponent(profile.githubUsername)} target="_blank" rel="noopener noreferrer nofollow">{copy.github}</a>}</div>
    </>}
  </article></main>;
}
