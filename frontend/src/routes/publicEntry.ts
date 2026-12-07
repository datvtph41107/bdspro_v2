import { matchRoutes, generatePath } from 'react-router-dom';
import { usernameIssue } from '../core/validation/identity.js';
import { publicProfileRoute } from '../config/routes.config.ts';
import { lazyFeature } from '../app/lazyFeature.ts';

// Isolated public entry: do not import App, Redux, or authenticated views.
const profileEntry = Object.freeze({
    ...publicProfileRoute,
    entry: 'src/views/account/PublicProfile/index.js',
    ...lazyFeature(() => import('../views/account/PublicProfile/index.js')),
});

export const publicEntries = [profileEntry];

export function matchPublicRoute(pathname: string) {
    const match = matchRoutes(publicEntries, pathname)?.at(-1);
    const username = match?.params.username;
    if (!match || typeof username !== 'string' ||
        username !== username.trim() || usernameIssue(username) !== null) {
        return null;
    }
    return { route: match.route, params: { username } };
}

export function publicProfileHref(username: string): string {
    return generatePath(publicProfileRoute.path, { username: encodeURIComponent(username) });
}
