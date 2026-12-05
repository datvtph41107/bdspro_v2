import { z } from 'zod';
import { decodeSchema } from '../core/http/contract.ts';

// Project only fields exposed by the public profile view. This schema is
// independent of account/session contracts and is not authorization evidence.
const publicProfileSchema = z.object({
    username: z.string(),
    displayName: z.string(),
    bio: z.string(),
    website: z.string(),
    twitterUsername: z.string(),
    githubUsername: z.string(),
});

export type PublicProfile = z.infer<typeof publicProfileSchema>;

export function decodePublicProfile(data: unknown, expectedUsername: string): PublicProfile {
    const profile = decodeSchema(data, publicProfileSchema);
    if (profile.username !== expectedUsername) throw new Error('unexpected_response');
    return profile;
}
