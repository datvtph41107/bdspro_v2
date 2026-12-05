import LoadingIndicator from '~/components/ui/LoadingIndicator';
import { Anchor } from '../../../components/ui/Anchor/index.js';
import { useResources } from '../../../core/i18n/index.js';
import React,{useEffect} from 'react';
import { useScopedRead } from '../../../hooks/useScopedRead.js';
import { readPublicProfile } from '../../../services/publicProfileService.ts';
import { Button } from '../../../components/ui/Button/index.js';
import ProfileCover from '../components/ProfileCover/index.js';
import styles from './PublicProfile.module.css';
function safeWebsite(value){try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:''}catch{return ''}}
export default function PublicProfile({username}){
  const copy = useResources($ => $.account.PublicProfile);
  const common = useResources($ => $.common);
  const read=useScopedRead({
    scopeKey:username,
    read:({signal})=>readPublicProfile(username,{signal}),
  });
  const profile=read.data;
  // Preserve identical feedback for private and nonexistent profiles.
  const error=read.failure?(read.failure.status===404?'profile_not_found_or_private':'could_not_load_profile'):'';
  useEffect(()=>{document.title=copy.title+' | BDSPro'},[copy.title]);
  const website=profile&&safeWebsite(profile.website);
  return <main className={styles.page}><header><Anchor href="/">{copy.bdspro}</Anchor></header><article>
    {error?<div role="alert"><p>{copy[error]}</p>{error==='could_not_load_profile'&&<Button variant="secondary" onClick={read.refresh}>{common.retry}</Button>}</div>:!profile?<LoadingIndicator variant="skeleton" label={copy.loading_profile}/>:<>
      <ProfileCover name={profile.displayName}/><h1>{profile.displayName}</h1><p>@{profile.username}</p>
      {profile.bio&&<p className={styles.bio}>{profile.bio}</p>}
      <div className={styles.links}>{website&&<Anchor href={website} target="_blank" rel="noopener noreferrer nofollow">{copy.website}</Anchor>}{profile.twitterUsername&&<Anchor href={'https://x.com/'+encodeURIComponent(profile.twitterUsername)} target="_blank" rel="noopener noreferrer nofollow">{copy.twitter}</Anchor>}{profile.githubUsername&&<Anchor href={'https://github.com/'+encodeURIComponent(profile.githubUsername)} target="_blank" rel="noopener noreferrer nofollow">{copy.github}</Anchor>}</div>
    </>}
  </article></main>;
}
