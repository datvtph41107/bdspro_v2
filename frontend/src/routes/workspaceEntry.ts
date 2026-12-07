import { isBoundedID } from '../core/http/contract.ts';
import { routePrivate } from '../config/routes.config.ts';
import type { RouteTarget } from './location.ts';

export type WorkspaceEntry = Readonly<{ kind: 'personal' | 'team'; id: string }>;

// Current schema: a team IS a workspace. Personal detail has its own ID.
// This helper is deliberately navigation-only, never access evidence.
// A future child workspace route will replace this mapping.
export function workspaceEntryTarget(entry: WorkspaceEntry): RouteTarget {
    if (!isBoundedID(entry?.id)) return { page: routePrivate.workspaces.id, teamId: null };
    if (entry.kind === 'team') return { page: routePrivate.teamProfile.id, teamId: entry.id };
    if (entry.kind === 'personal') return { page: routePrivate.personalWorkspaceDetail.id, teamId: null, workspaceId: entry.id };
    return { page: routePrivate.workspaces.id, teamId: null };
}
