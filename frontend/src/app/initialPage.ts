import { routePublic, routePrivate } from '../config/routes.config.ts';
import type { consumeAuthProofs } from '../core/security/authLinks.ts';
import type { SessionRecord } from '../core/session/sessionStorage.ts';

type StartupSelection = ReturnType<typeof consumeAuthProofs> & {
    initialRecord: SessionRecord | null;
    requestedPage: string | null;
};

// Startup route selection. No browser I/O, React state or authentication decisions.
// Proof routes precede browser restoration; protected routes require server validation.
export function resolveInitialPage(runtime: StartupSelection, hasCandidates: boolean, protectedPages: readonly string[]): string {
  const { initialEmailChangeAuthorization, initialEmailChangeLink, initialRegistrationLink,
    initialResetLink, initialCallback, initialRecord, requestedPage } = runtime;
  if (initialEmailChangeAuthorization) return routePublic.emailChangeAuthorize.id;
  if (initialEmailChangeLink) return routePublic.emailChangeVerify.id;
  if (initialRegistrationLink) return routePublic.registrationLink.id;
  if (initialResetLink) return routePublic.resetPassword.id;
  if (initialCallback?.intent === 'link' && initialRecord) return routePrivate.googleLink.id;
  if (initialCallback?.from === routePrivate.switchAccount.id && initialRecord) return routePrivate.switchAccount.id;
  if (initialCallback?.from === 'register') return routePublic.signUp.id;
  if (initialCallback?.intent === 'login') return routePublic.signIn.id;
  // A selected record is only a restoration candidate. Retain the real
  // destination; rendering remains blocked until its profile is confirmed.
  if (initialRecord) return requestedPage && (protectedPages.includes(requestedPage) || requestedPage === routePublic.continueAccount.id || requestedPage === routePrivate.switchAccount.id)
    ? requestedPage : routePrivate.account.id;
  if (requestedPage === routePrivate.switchAccount.id) return routePublic.signIn.id;
  // Explicit guest forms remain available without a current browser identity.
  if (requestedPage === routePublic.signIn.id || requestedPage === routePublic.signUp.id) return requestedPage;
  // A direct chooser URL is checked even when local metadata is missing.
  // Continue is a neutral recovery route; the server can return at most one identity.
  if (requestedPage === routePublic.continueAccount.id || (requestedPage && protectedPages.includes(requestedPage)) || hasCandidates) return routePublic.continueAccount.id;
  if (requestedPage && requestedPage !== routePublic.continueAccount.id &&
      !protectedPages.includes(requestedPage)) return requestedPage;
  return routePublic.signIn.id;
}
