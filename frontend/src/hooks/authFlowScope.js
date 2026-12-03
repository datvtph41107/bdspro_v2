import { sameRecord } from '../core/session/session-store.js';

// Flow proof and route instance are independent invalidation domains.
// Capturing their revisions never consumes a proof or cancels a server write.
export function captureFlowRevision({ revision, revisionRef }) {
    const proofVersion = revision.current;
    const routeVersion = revisionRef.current;
    return () => revision.current === proofVersion && revisionRef.current === routeVersion;
}

// A null selection is valid only for a flow that started without a session.
export function captureAuthFlowScope({ revision, revisionRef, pageRef, selectedRef, page = pageRef.current }) {
    const currentRevision = captureFlowRevision({ revision, revisionRef });
    const record = selectedRef.current;

    return {
        page,
        record,
        current: () => currentRevision() && pageRef.current === page &&
            (record ? sameRecord(selectedRef.current, record) : !selectedRef.current),
    };
}
