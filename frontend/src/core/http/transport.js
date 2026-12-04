import { httpConfig } from '../../config/http.config.js';
import { isBoundedID } from './contract.js';

/** @typedef {{kind:'public'}|{kind:'issuance'}|{kind:'session',sessionId:string}} RequestTransport */
export const publicTransport = Object.freeze({ kind: 'public' });
export const issuanceTransport = Object.freeze({ kind: 'issuance' });

function validateSessionId(sessionId) {
  if (!isBoundedID(sessionId)) {
    throw new Error('invalid_session_id');
  }
  return sessionId;
}

export function sessionTransport(sessionId) {
  return Object.freeze({ kind: 'session', sessionId: validateSessionId(sessionId) });
}

/** @param {RequestTransport} transport */
export function applyTransport(headers, transport, method, path) {
  switch (transport.kind) {
    case 'public': return;
    case 'issuance':
      if (method !== 'POST' || !httpConfig.issuancePaths.includes(path.slice(httpConfig.prefix.length))) {
        throw new Error('invalid_session_transport');
      }
      headers[httpConfig.transportHeader] = 'cookie';
      return;
    case 'session':
      headers[httpConfig.sessionHeader] = validateSessionId(transport.sessionId);
      return;
    default: throw new Error('invalid_request_policy');
  }
}
