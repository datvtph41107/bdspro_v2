import { createSelector, createSlice } from '@reduxjs/toolkit';
import { sessionKey } from '../../core/session/session-store.js';
import { emptyServerErrors } from '../../core/validation/server-errors.js';
import { selectSelectedSession } from './session.slice.js';

export function initialOperation(notice = '') {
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
        setNotice(state, { payload }) {
            state.notice = payload;
        },
        setFailure(state, { payload }) {
            state.failure = payload;
        },
        clearFailure(state, { payload: key }) {
            if (state.failure?.key === key) state.failure = '';
        },
        setFieldIssue: {
            prepare: ({ scope, field, code }) => ({
                payload: {
                    page: scope.page,
                    revision: scope.epoch,
                    selectionKey: sessionKey(scope.record),
                    field,
                    code,
                },
            }),
            reducer(state, { payload }) {
                state.fieldIssue = payload;
            },
        },
        clearFieldError(state, { payload }) {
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

export const selectBusy = state => state.operation.busy;
export const selectNotice = state => state.operation.notice;
export const selectFailure = state => state.operation.failure;

export const selectServerErrors = createSelector(
    [
        state => state.operation.fieldIssue,
        selectSelectedSession,
        state => state.navigation.page,
        state => state.navigation.revision,
    ],
    (issue, selection, page, revision) =>
        issue && issue.page === page && issue.revision === revision &&
        issue.selectionKey === sessionKey(selection)
            ? { [issue.field]: issue.code }
            : emptyServerErrors,
);

export default slice.reducer;
