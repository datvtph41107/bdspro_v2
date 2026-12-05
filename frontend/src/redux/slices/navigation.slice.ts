import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../store.ts';
import { pages } from '../../routes/pages.js';
import { routePublic } from '../../config/routes.config.js';
import { RouteAccess, teamIdParameter } from '../../config/route.constants.js';
import { selectSessionConfirmed } from './session.slice.ts';

export function initialNavigation(page: string = routePublic.signIn.id, teamId: string | null = null) {
    return {
        page,
        teamId: pages[page]?.path?.includes(teamIdParameter) ? teamId : null,
        revision: 0,
    };
}

// The internal screen is not necessarily a browser URL. Proof screens
// and explicit restarts require their own in-memory identity.
const slice = createSlice({
    name: 'navigation',
    initialState: initialNavigation(),
    reducers: {
        commitNavigation(state, { payload }: PayloadAction<{ page: string; teamId: string | null }>) {
            state.page = payload.page;
            state.teamId = payload.teamId;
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
    return pages[page]?.access === RouteAccess.Session && !selectSessionConfirmed(state)
        ? routePublic.loading.id : page;
};
export default slice.reducer;
