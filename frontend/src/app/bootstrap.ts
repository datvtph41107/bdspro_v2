import { discardLegacy, records, selectedRecord, selectRecord, readLastRoute, replaceBrowserRecords } from '../core/session/sessionStorage.ts';
import { createSessionRuntime } from '../core/session/sessionRuntime.ts';
import { readRoute, startupPrivatePath } from '../routes/location.ts';
import { resolveInitialPage } from './initialPage.ts';
import type { consumeAuthProofs } from '../core/security/authLinks.ts';
import { protectedPages, pages, routePublic } from '../config/routes.config.ts';
import { RouteAccess } from '../config/route.constants.ts';

// main.tsx consumes callback credentials before loading application modules.
// Bootstrap receives the already-consumed proofs; it never reads callback URLs.
export async function bootstrap(proofs: ReturnType<typeof consumeAuthProofs>) {
  const { initialResetLink, initialRegistrationLink, initialEmailChangeLink,
    initialEmailChangeAuthorization, initialCallback } = proofs;
  const legacyDiscarded = discardLegacy();
  const switching = initialCallback?.from === 'switch-account';
  if (initialResetLink || initialRegistrationLink || initialEmailChangeLink ||
      initialEmailChangeAuthorization || (initialCallback?.intent === 'login' && !switching)) selectRecord(null);
  let requestedRoute = readRoute();
  // A new tab always resolves the same server-owned browser context.
  // Tab metadata is a restoration hint only, never a selectable credential.
  const hasProof = Boolean(initialResetLink || initialRegistrationLink || initialEmailChangeLink ||
    initialEmailChangeAuthorization || initialCallback);
  let initialRecord = selectedRecord();
  let discoveryUnavailable = false;
  if (!hasProof || switching || initialCallback?.intent === 'link' || initialEmailChangeLink || initialEmailChangeAuthorization) {
    try {
      const { sessionService } = await import('../services/sessionService.ts');
      const [record = null] = await sessionService.browserSessions();
      replaceBrowserRecords(record);
      // Email proof screens keep their own proof-specific admission. Their
      // exact issuing ID is resolved from the server-verified registry.
      if (!initialEmailChangeLink && !initialEmailChangeAuthorization) {
        selectRecord(record);
        initialRecord = record;
      }
    } catch {
      // A network error is not logout. An existing hint still requires a
      // fresh profile; without a hint the neutral retry route owns recovery.
      discoveryUnavailable = true;
    }
  }
  const candidates = records();
  // Direct URL entry loads a new document. For a forbidden guest URL,
  // resume the last durable route only for this same selected session.
  if (initialRecord && !hasProof && requestedRoute.page &&
      (pages[requestedRoute.page]?.access === RouteAccess.Guest || requestedRoute.page === routePublic.forgotPassword.id)) {
    const lastPath = readLastRoute(initialRecord);
    if (lastPath) {
      const lastRoute = readRoute(lastPath);
      if (lastRoute.page && protectedPages.includes(lastRoute.page)) requestedRoute = lastRoute;
    }
  }
  const requestedPage = requestedRoute.page ?? null;
  const hasCandidates = !initialRecord && candidates.length > 0;
  const initialPage = discoveryUnavailable && !initialRecord && !hasProof
    ? routePublic.continueAccount.id
    : resolveInitialPage({ ...proofs, initialRecord, requestedPage }, hasCandidates, protectedPages);
  // Full-document URL entry precedes BrowserRouter's history subscription.
  // Normalize once here so its initial location and Redux start in agreement.
  // Proof URLs have their own one-time consumption and are never rewritten here.
  const startupPath = startupPrivatePath(initialPage, requestedRoute, Boolean(initialRecord), hasProof);
  if (startupPath && (location.pathname !== startupPath || location.search || location.hash)) {
    history.replaceState(history.state, '', startupPath);
  }
  // The verification owner releases this one startup reference on feature
  // adoption or cancellation. The durable runtime retains only metadata.
  const startupProofs: { current: ReturnType<typeof consumeAuthProofs> | null } = { current: proofs };
  const runtime = {
    startupProofs,
    hasStartupProof: hasProof,
    initialEmail: initialRegistrationLink?.email || initialResetLink?.email || '',
    initialStaySignedIn: initialCallback?.from === 'register' || Boolean(initialCallback && 'staySignedIn' in initialCallback && initialCallback.staySignedIn),
    initialCallbackError: initialCallback?.error,
    initialCallbackIntent: initialCallback?.intent,
    legacyDiscarded, initialRecord, initialPage,
    requestedPage, requestedTeamId: requestedRoute.teamId ?? null,
    requestedWorkspaceId: requestedRoute.workspaceId ?? null,
    sessionRuntime: createSessionRuntime({
      discoverSessions: async options => (await import('../services/sessionService.ts')).sessionService.browserSessions(options),
      readSession: async id => (await import('../services/sessionService.ts')).sessionService.session(id),
      readProfile: async (id, options) => (await import('../services/accountService.ts')).accountService.restoreProfile(id, options),
      sendActivity: async (id, current) => {
        const { sessionService } = await import('../services/sessionService.ts');
        if (current()) await sessionService.activity(id);
      },
    }),
  };
  return Object.freeze(runtime);
}

export type AppRuntime = Awaited<ReturnType<typeof bootstrap>>;
