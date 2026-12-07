import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../store.ts';
import type { WorkspaceDetail } from '~/schemas/workspace.schema.ts';
import { commitNavigation } from './navigation.slice.ts';
import { selectSession, retryProfile } from './session.slice.ts';

type TeamLabel = Pick<WorkspaceDetail['workspace'], 'id' | 'name' | 'logoColor'>;
type SelectedTeamLabel = TeamLabel & {
    checkedAt?: number;
    accessExpiresAt?: string;
};
type WorkspaceState = {
    currentTeam: SelectedTeamLabel | null;
    routeTeam: TeamLabel | null;
};

const initialState: WorkspaceState = { currentTeam: null, routeTeam: null };

// Display metadata only. Membership, roles, grant authorization and
// workspace detail remain in RTK Query / fresh server reads.
function teamLabel(team: TeamLabel): TeamLabel {
    return { id: team.id, name: team.name, logoColor: team.logoColor };
}

const slice = createSlice({
    name: 'workspace',
    initialState,
    reducers: {
        setCurrentTeam: {
            prepare: (team: SelectedTeamLabel | null) => ({
                payload: team ? {
                    ...teamLabel(team),
                    checkedAt: team.checkedAt,
                    accessExpiresAt: team.accessExpiresAt,
                } : null,
            }),
            reducer(state, { payload }: PayloadAction<SelectedTeamLabel | null>) {
                const previous = state.currentTeam;
                if (previous === null && payload === null) return;
                if (previous && payload && previous.id === payload.id &&
                    previous.name === payload.name && previous.logoColor === payload.logoColor &&
                    previous.checkedAt === payload.checkedAt &&
                    previous.accessExpiresAt === payload.accessExpiresAt) return;
                state.currentTeam = payload;
            },
        },
        setRouteTeam: {
            prepare: (team: TeamLabel | null) => ({ payload: team ? teamLabel(team) : null }),
            reducer(state, { payload }: PayloadAction<TeamLabel | null>) {
                const previous = state.routeTeam;
                if (previous === null && payload === null) return;
                if (previous && payload && previous.id === payload.id &&
                    previous.name === payload.name && previous.logoColor === payload.logoColor) return;
                state.routeTeam = payload;
            },
        },
    },
    extraReducers: builder => {
        builder
            .addCase(commitNavigation, state => { state.routeTeam = null; })
            .addCase(selectSession, () => initialState)
            .addCase(retryProfile, () => initialState);
    },
});

export const { setCurrentTeam, setRouteTeam } = slice.actions;
export const selectCurrentTeam = (state: RootState) => state.workspace.currentTeam;
export const selectRouteTeam = (state: RootState) => {
    const team = state.workspace.routeTeam;
    return team?.id === state.navigation.teamId ? team : null;
};
export default slice.reducer;
