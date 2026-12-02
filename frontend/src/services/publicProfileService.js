import { api } from '../core/http/api.js';
import { decode, isString } from '../core/http/contract.js';

// The public entry has no dependency on account mutations or session decoders.
export async function readPublicProfile(username, options) {
  const data = await api.public.get('/profiles/' + encodeURIComponent(username), options);
  return decode(data, value => value &&
    ['username', 'displayName', 'bio', 'website', 'twitterUsername', 'githubUsername']
      .every(key => isString(value[key])));
}
