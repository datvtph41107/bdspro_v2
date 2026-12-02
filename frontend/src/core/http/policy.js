import { httpConfig } from '../../config/http.config.js';

/** @typedef {{kind:'public'}|{kind:'issuance'}|{kind:'session',sessionId:string}} RequestPolicy */
export const publicPolicy = Object.freeze({ kind: 'public' });
export const issuancePolicy = Object.freeze({ kind: 'issuance' });

function validateSessionId(sessionId) {
  if (typeof sessionId !== 'string' || !/^[1-9][0-9]{0,18}$/.test(sessionId)) {
    throw new Error('invalid_session_id');
  }
  return sessionId;
}

export function sessionPolicy(sessionId) {
  return Object.freeze({ kind: 'session', sessionId: validateSessionId(sessionId) });
}

/** @param {RequestPolicy} policy */
export function applyPolicy(headers, policy, method, path) {
  switch (policy.kind) {
    case 'public': return;
    case 'issuance':
      if (method !== 'POST' || !httpConfig.issuancePaths.includes(path.slice(httpConfig.prefix.length))) {
        throw new Error('invalid_session_transport');
      }
      headers[httpConfig.transportHeader] = 'cookie';
      return;
    case 'session':
      headers[httpConfig.sessionHeader] = validateSessionId(policy.sessionId);
      return;
    default: throw new Error('invalid_request_policy');
  }
}
