import { discardLegacy, records, selectedRecord, selectRecord } from '../core/session/sessionStorage.ts';
import { createSessionRuntime } from '../core/session/sessionRuntime.ts';
import { readRoute } from '../routes/location.js';
import { protectedPages } from '../routes/pages.js';
import { resolveInitialPage } from './initial-page.js';
import { routePublic } from '../config/routes.config.js';

// main.jsx consumes callback credentials before loading application modules.
// Bootstrap receives the already-consumed proofs; it never reads callback URLs.
export function bootstrap(proofs) {
  const { initialResetLink, initialRegistrationLink, initialEmailChangeLink,
    initialEmailChangeAuthorization, initialCallback } = proofs;
  const legacyDiscarded = discardLegacy();
  if (initialResetLink || initialRegistrationLink || initialEmailChangeLink ||
      initialEmailChangeAuthorization || initialCallback?.intent === 'login') selectRecord(null);
  const requestedRoute = readRoute();
  // Explicit account selection routes release only this tab's selection.
  // Preserve callback/proof precedence and the remembered session registry.
  if (!initialCallback && (requestedRoute.page === routePublic.signIn.id ||
      requestedRoute.page === routePublic.continueAccount.id)) selectRecord(null);
  const runtime = {
    initialResetLink, initialRegistrationLink, initialEmailChangeLink, initialEmailChangeAuthorization,
    legacyDiscarded, initialCallback, initialRecord: selectedRecord(),
    requestedPage: requestedRoute.page, requestedTeamId: requestedRoute.teamId,
    sessionRuntime: createSessionRuntime({
      readSession: async id => (await import('../services/sessionService.js')).sessionService.session(id),
      readProfile: async (id, options) => (await import('../services/accountService.js')).accountService.restoreProfile(id, options),
      sendActivity: async (id, current) => {
        const { sessionService } = await import('../services/sessionService.js');
        if (current()) await sessionService.activity(id);
      },
    }),
  };
  const hasCandidates = !runtime.initialRecord && records().length > 0;
  return Object.freeze({ ...runtime, initialPage: resolveInitialPage(runtime, hasCandidates, protectedPages) });
}
