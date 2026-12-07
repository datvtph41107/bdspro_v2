// Browser inspection and activity cadence only. Session expiry is set by Go.
export const sessionConfig = Object.freeze({
  pollInterval: 60_000,
  activityInterval: 60_000,
  candidateConcurrency: 4,
});
