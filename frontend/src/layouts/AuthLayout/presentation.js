import { routePublic } from '../../config/routes.config.js';

// Auth shell presentation only. No access, proof or navigation policy.
export const compactPageIds = Object.freeze([routePublic.signInTimeout.id, routePublic.signIn.id, routePublic.mfaLogin.id, routePublic.continueAccount.id, routePublic.recoverySent.id, routePublic.resetPassword.id, routePublic.resetSuccess.id, routePublic.signUp.id, routePublic.forgotPassword.id]);
const compactFrames = new Set([routePublic.signInTimeout.id, routePublic.signIn.id, routePublic.continueAccount.id, routePublic.loading.id]);

const compactPages = new Set(compactPageIds);
export const isCompactPage = page => compactPages.has(page);
export const isCompactFrame = page => compactFrames.has(page);
export const hasSignupIntro = page => page === routePublic.signUp.id;
