import { api } from '../core/http/api.ts';
import type { RequestOptions } from '../core/http/request.ts';
import { decodePublicProfile } from '../schemas/publicProfile.schema.ts';

// Public entry remains independent of account mutations and session decoders.
export async function readPublicProfile(username: string, options?: RequestOptions) {
    // The public route admits ASCII usernames; Go normalizes their case.
    const expectedUsername = username.toLowerCase();
    const data = await api.public.get('/profiles/' + encodeURIComponent(username), options);
    return decodePublicProfile(data, expectedUsername);
}
