// Public browser transport configuration, never credentials.
export const httpConfig = Object.freeze({
  prefix: '/api/v1',
  timeout: 30_000,
  sessionHeader: 'X-BDSPro-Session',
  transportHeader: 'X-BDSPro-Transport',
  discoveryPath: '/auth/browser-sessions',
  issuancePaths: Object.freeze(['/auth/login', '/auth/google/complete', '/auth/mfa/complete'] as const),
});
