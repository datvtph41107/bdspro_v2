import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../store.ts';
import type { RouteTarget } from '../../routes/location.ts';
import { normalizeRouteTarget, visiblePage } from '../../routes/location.ts';
import { routePublic } from '../../config/routes.config.ts';
import { selectSessionConfirmed } from './session.slice.ts';

export function initialNavigation(page: string = routePublic.signIn.id, teamId: string | null = null, workspaceId: string | null = null) {
    const target = normalizeRouteTarget(page, teamId, workspaceId);
    return { ...target, workspaceId: target.workspaceId ?? null, revision: 0 };
}

// The internal screen is not necessarily a browser URL. Proof screens
// and explicit restarts require their own in-memory identity.
const slice = createSlice({
    name: 'navigation',
    initialState: initialNavigation(),
    reducers: {
        commitNavigation(state, { payload }: PayloadAction<RouteTarget>) {
            state.page = payload.page;
            state.teamId = payload.teamId;
            state.workspaceId = payload.workspaceId ?? null;
            state.revision++;
        },
    },
});

export const { commitNavigation } = slice.actions;
export const selectNavigation = (state: RootState) => state.navigation;

// A requested private page may remain selected while restoration renders Loading.
// Derived, never a second navigation state or a new browser history entry.
export const selectViewPage = (state: RootState): string => {
    const { page } = selectNavigation(state);
    return visiblePage(page, selectSessionConfirmed(state));
};
export default slice.reducer;
