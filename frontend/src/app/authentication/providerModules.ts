import { routePublic, routePrivate } from '../../config/routes.config.ts';
import { lazyFeature } from '../lazyFeature.ts';

// Each provider shares its import promise between rendering and preloading.
// The build report uses the same entry and page membership.
const authentication = {
    entry: 'src/app/authentication/AuthenticationProvider.jsx',
    ...lazyFeature(() => import('./AuthenticationProvider.jsx')),
};

const passwordReset = {
    entry: 'src/app/authentication/PasswordResetProvider.jsx',
    ...lazyFeature(() => import('./PasswordResetProvider.jsx')),
};

const emailChange = {
    entry: 'src/app/authentication/EmailChangeProvider.jsx',
    ...lazyFeature(() => import('./EmailChangeProvider.jsx')),
};

const googleAccount = {
    entry: 'src/app/authentication/GoogleAccountProvider.jsx',
    ...lazyFeature(() => import('./GoogleAccountProvider.jsx')),
};

export function providerForPage(page: string) {
    switch (page) {
        case routePublic.signIn.id:
        case routePublic.mfaLogin.id:
        case routePublic.signUp.id:
        case routePublic.registrationCode.id:
        case routePublic.registrationLink.id:
        case routePublic.registrationVerified.id:
            return authentication;
        case routePublic.recoverySent.id:
        case routePublic.resetPassword.id:
        case routePublic.forgotPassword.id:
            return passwordReset;
        case routePrivate.changeEmailMailbox.id:
        case routePrivate.changeEmailMailboxSent.id:
        case routePrivate.changeEmail.id:
        case routePrivate.changeEmailSent.id:
        case routePublic.emailChangeAuthorize.id:
        case routePublic.emailChangeSentMailbox.id:
        case routePublic.emailChangeVerify.id:
            return emailChange;
        case routePrivate.authorizedApps.id:
        case routePrivate.googleLink.id:
        case routePrivate.googleUnlink.id:
            return googleAccount;
        default:
            return null;
    }
}
