import { sameRecord } from '../core/session/session-store.js';

// Snapshot the origin and flow revision before awaiting. A null selection
// is valid only for a flow that started without a selected session.
// The calling flow alone invalidates its revision and consumes its proof.
export function captureAuthFlowScope({revision,pageRef,selectedRef,page=pageRef.current}) {
  const version = revision.current;
  const record = selectedRef.current;
  return {
    page,record,
    current:()=>revision.current === version && pageRef.current === page &&
      (record ? sameRecord(selectedRef.current,record) : !selectedRef.current),
  };
}
