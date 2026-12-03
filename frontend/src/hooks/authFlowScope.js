import { sameRecord } from '../core/session/session-store.js';

// Snapshot the origin and flow revision before awaiting. A null selection
// is valid only for a flow that started without a selected session.
// The calling flow alone invalidates its revision and consumes its proof.
export function captureAuthFlowScope({revision,revisionRef,pageRef,selectedRef,page=pageRef.current}) {
  const version = revision.current;
  const record = selectedRef.current;
  const routeRevision = revisionRef.current;
  return {
    page,record,
    current:()=>revision.current === version && revisionRef.current === routeRevision && pageRef.current === page &&
      (record ? sameRecord(selectedRef.current,record) : !selectedRef.current),
  };
}
