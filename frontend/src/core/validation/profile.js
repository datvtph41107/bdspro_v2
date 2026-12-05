import { usernameIssue } from './identity.js';
import { codePointLength, utf8Length } from './text.js';

export const BIO_MAX_LENGTH = 140;
export const bioLength = value => codePointLength(value.trim());

export const occupations = Object.freeze(['broker','investor','property_owner','buyer_renter','business','student','other']);

export function displayNameIssue(value) {
  const name=value.trim();
  if (!name) return 'nameRequired';
  if (codePointLength(name)>100) return 'nameLength';
  return /[\u0000\r\n]/.test(name) || !name.isWellFormed() ? 'nameInvalid' : null;
}
export function bioIssue(value) {
  const bio=value.trim();
  return bioLength(value)>BIO_MAX_LENGTH || bio.includes('\u0000') || !bio.isWellFormed() ? 'bioInvalid' : null;
}
export function websiteIssue(value) {
  const address=value.trim();
  if (!address) return null;
  // WHATWG URL can repair a missing host or discard empty userinfo.
  // Check the original authority before parsing, as the Go API requires it.
  const authority=/^https?:\/\/([^/?#\\]+)(?:[/?#]|$)/.exec(address)?.[1];
  if (!address.isWellFormed() || utf8Length(address)>2048 || !authority || authority.includes('@')) return 'websiteInvalid';
  try {
    const url=new URL(address);
    return url.hostname && !url.username && !url.password && !/\s/.test(address) ? null : 'websiteInvalid';
  } catch { return 'websiteInvalid'; }
}
export const onboardingRules=Object.freeze({
  displayName:displayNameIssue,
  occupation:value=>occupations.includes(value)?null:'occupationRequired',
});
export const profileRules=Object.freeze({
  ...onboardingRules,
  username:(value, values)=>value.trim() || values.isPublic ? usernameIssue(value) : null,
  bio:bioIssue, website:websiteIssue,
  twitterUsername:value=>!value.trim()||/^[A-Za-z0-9_]{1,15}$/.test(value.trim())?null:'twitterInvalid',
  githubUsername:value=>!value.trim()||/^[A-Za-z0-9-]{1,39}$/.test(value.trim())?null:'githubInvalid',
});
