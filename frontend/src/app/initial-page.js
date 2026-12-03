// Startup navigation policy. No browser I/O, React state or authentication decisions.
// Proof routes precede remembered candidates; protected routes require server validation.
export function resolveInitialPage(runtime, hasCandidates, protectedPages) {
  const { initialEmailChangeAuthorization, initialEmailChangeLink, initialRegistrationLink,
    initialResetLink, initialCallback, initialRecord, requestedPage } = runtime;
  if (initialEmailChangeAuthorization) return 'change-email-authorize';
  if (initialEmailChangeLink) return 'change-email-verify';
  if (initialRegistrationLink) return 'register-link';
  if (initialResetLink) return 'reset-link';
  if (initialCallback?.intent === 'link' && initialRecord) return 'google-link';
  if (initialCallback?.from === 'register') return 'register';
  if (initialCallback?.intent === 'login') return 'login';
  if (initialRecord) return 'loading';
  if (requestedPage === 'continue') return hasCandidates ? 'continue' : 'login';
  if (requestedPage && !protectedPages.includes(requestedPage)) return requestedPage;
  return hasCandidates ? 'continue' : 'login';
}
