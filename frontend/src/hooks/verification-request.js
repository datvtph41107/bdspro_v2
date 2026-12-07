import { sameRecord } from '../core/session/sessionStorage.ts';

// Verification proof and route instance are independent invalidation domains.
// Capturing their revisions never consumes a proof or cancels a server write.
export function captureVerificationRevision({ revision, revisionRef }) {
    const proofVersion = revision.current;
    const routeVersion = revisionRef.current;
    return () => revision.current === proofVersion && revisionRef.current === routeVersion;
}

// A null selection is valid only for a verification request that started without a session.
export function captureVerificationRequest({ revision, revisionRef, pageRef, selectedRef, routeRevision, restoreRevision, page = pageRef.current }) {
    const currentRevision = captureVerificationRevision({ revision, revisionRef });
    const record = selectedRef.current;

    return {
        page,
        record,
        current: () => currentRevision() && revisionRef.current === routeRevision &&
            selectedRef.restoreRevision === restoreRevision && pageRef.current === page &&
            (record ? sameRecord(selectedRef.current, record) : !selectedRef.current),
    };
}
