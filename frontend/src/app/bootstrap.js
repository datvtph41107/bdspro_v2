import { readResetLink, readRegistrationLink, readEmailChangeLink, readEmailChangeAuthorization, readCallback } from '../core/security/auth-links.js';
import { discardLegacy, records, selectedRecord, selectRecord } from '../core/session/session-store.js';
import { createSessionRuntime } from '../core/session/session.js';
import { sessionService } from '../services/sessionService.js';
import { readRoute, protectedPages } from '../routes/history.js';
import { rememberedAccounts } from '../core/session/remembered-accounts.js';
import { resolveInitialPage } from './initial-page.js';

// Called exactly once at entry; callback credentials are consumed before React mounts.
export function bootstrap() {
  const initialResetLink = readResetLink();
  const initialRegistrationLink = readRegistrationLink();
  const initialEmailChangeLink = readEmailChangeLink();
  const initialEmailChangeAuthorization = readEmailChangeAuthorization();
  const initialCallback = readCallback();
  const legacyDiscarded = discardLegacy();
  if (initialResetLink || initialRegistrationLink || initialEmailChangeLink ||
      initialEmailChangeAuthorization || initialCallback?.intent === 'login') selectRecord(null);
  const requestedRoute = readRoute();
  const runtime = {
    initialResetLink, initialRegistrationLink, initialEmailChangeLink, initialEmailChangeAuthorization,
    legacyDiscarded, initialCallback, initialRecord: selectedRecord(),
    requestedPage: requestedRoute.page, requestedTeamId: requestedRoute.teamId,
    sessionRuntime: createSessionRuntime({ readSession: sessionService.session, sendActivity: sessionService.activity }),
  };
  const hasCandidates = !runtime.initialRecord && (rememberedAccounts().length > 0 || records().length > 0);
  return Object.freeze({ ...runtime, initialPage: resolveInitialPage(runtime, hasCandidates, protectedPages) });
}
