import { createSelector, createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { sessionKey } from '../../core/session/sessionStorage.ts';
import type { SessionRecord } from '../../core/session/sessionStorage.ts';
import type { MessageValue } from '../../core/i18n/message.js';
import type { RootState } from '../store.ts';
import { emptyServerErrors } from '../../core/validation/server-errors.js';
import { selectSelectedSession, selectRestoreRevision } from './session.slice.ts';

type FieldIssue = { page: string; revision: number; restoreRevision: number; selectionKey: string; field: string; code: string };
type FieldErrorInput = {
    scope: { page: string; epoch: number; restoreRevision: number; record: SessionRecord | null };
    field: string;
    code: string;
};
type OperationState = { busy: boolean; notice: MessageValue; failure: MessageValue; fieldIssue: FieldIssue | null };

export function initialOperation(notice: MessageValue = ''): OperationState {
    return { busy: false, notice, failure: '', fieldIssue: null };
}

const slice = createSlice({
    name: 'operation',
    initialState: initialOperation(),
    reducers: {
        startOperation(state) {
            state.busy = true;
        },
        finishOperation(state) {
            state.busy = false;
        },
        setNotice(state, { payload }: PayloadAction<MessageValue>) {
            state.notice = payload;
        },
        setFailure(state, { payload }: PayloadAction<MessageValue>) {
            state.failure = payload;
        },
        clearFailure(state, { payload: key }: PayloadAction<string>) {
            if (typeof state.failure !== 'string' && state.failure.key === key) state.failure = '';
        },
        setFieldIssue: {
            prepare: ({ scope, field, code }: FieldErrorInput) => ({
                payload: {
                    page: scope.page,
                    revision: scope.epoch,
                    restoreRevision: scope.restoreRevision,
                    selectionKey: sessionKey(scope.record),
                    field,
                    code,
                },
            }),
            reducer(state, { payload }: PayloadAction<FieldIssue>) {
                state.fieldIssue = payload;
            },
        },
        clearFieldError(state, { payload }: PayloadAction<string>) {
            if (state.fieldIssue?.field === payload) state.fieldIssue = null;
        },
        clearFeedback(state) {
            state.notice = '';
            state.failure = '';
            state.fieldIssue = null;
        },
    },
});

export const {
    startOperation, finishOperation, setNotice, setFailure, clearFailure,
    setFieldIssue, clearFieldError, clearFeedback,
} = slice.actions;

export const selectBusy = (state: RootState) => state.operation.busy;
export const selectNotice = (state: RootState) => state.operation.notice;
export const selectFailure = (state: RootState) => state.operation.failure;

export const selectServerErrors = createSelector(
    [
        (state: RootState) => state.operation.fieldIssue,
        selectSelectedSession,
        (state: RootState) => state.navigation.page,
        (state: RootState) => state.navigation.revision,
        selectRestoreRevision,
    ],
    (issue, selection, page, revision, restoreRevision) =>
        issue && issue.page === page && issue.revision === revision && issue.restoreRevision === restoreRevision &&
        issue.selectionKey === sessionKey(selection)
            ? { [issue.field]: issue.code }
            : emptyServerErrors,
);

export default slice.reducer;
