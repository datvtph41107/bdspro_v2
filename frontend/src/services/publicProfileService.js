import { api } from '../core/http/api.ts';
import { decode, isString } from '../core/http/contract.ts';

// The public entry has no dependency on account mutations or session decoders.
export async function readPublicProfile(username, options) {
  // The public route admits ASCII usernames; Go normalizes their case.
  const expectedUsername = username.toLowerCase();
  const data = await api.public.get('/profiles/' + encodeURIComponent(username), options);
  return decode(data, value => value?.username === expectedUsername &&
    ['username', 'displayName', 'bio', 'website', 'twitterUsername', 'githubUsername']
      .every(key => isString(value[key])));
}
