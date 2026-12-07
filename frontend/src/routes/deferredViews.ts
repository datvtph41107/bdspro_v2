import { routePrivate } from '../config/routes.config.ts';
import { lazyFeature } from '../app/lazyFeature.ts';

// Independent view chunks used by both bindings and early route preloading.
// Keep these separate from the public/private collection loader.
export const mfaEnrollmentModule = Object.freeze({
    entry: 'src/views/security/MFAEnrollment/index.js',
    ...lazyFeature(() => import('../views/security/MFAEnrollment/index.js')),
});
export const mfaManagementModule = Object.freeze({
    entry: 'src/views/security/MFAManagement/index.js',
    ...lazyFeature(() => import('../views/security/MFAManagement/index.js')),
});

export function deferredModuleForPage(page: string) {
    switch (page) {
        case routePrivate.mfaEnrollment.id:
            return mfaEnrollmentModule;
        case routePrivate.mfaRegenerate.id:
        case routePrivate.mfaDisable.id:
            return mfaManagementModule;
        default:
            return null;
    }
}
