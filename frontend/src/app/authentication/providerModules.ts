import { routePublic, routePrivate } from '../../config/routes.config.ts';
import { lazyFeature } from '../lazyFeature.ts';

// Each provider shares its import promise between rendering and preloading.
// The build report uses the same entry and page membership.
const authentication = {
    entry: 'src/app/authentication/AuthenticationProvider.tsx',
    ...lazyFeature(() => import('./AuthenticationProvider.tsx')),
};

const passwordReset = {
    entry: 'src/app/authentication/PasswordResetProvider.tsx',
    ...lazyFeature(() => import('./PasswordResetProvider.tsx')),
};

const emailChange = {
    entry: 'src/app/authentication/EmailChangeProvider.tsx',
    ...lazyFeature(() => import('./EmailChangeProvider.tsx')),
};

const googleAccount = {
    entry: 'src/app/authentication/GoogleAccountProvider.tsx',
    ...lazyFeature(() => import('./GoogleAccountProvider.tsx')),
};

export function providerForPage(page: string) {
    switch (page) {
        case routePrivate.switchAccount.id:
        case routePublic.signIn.id:
        case routePublic.signUp.id:
        case routePublic.registrationLink.id:
            return authentication;
        case routePublic.resetPassword.id:
        case routePublic.forgotPassword.id:
            return passwordReset;
        case routePrivate.changeEmailMailbox.id:
        case routePrivate.changeEmail.id:
        case routePublic.emailChangeAuthorize.id:
        case routePublic.emailChangeVerify.id:
            return emailChange;
        case routePrivate.account.id:
        case routePrivate.googleLink.id:
        case routePrivate.googleUnlink.id:
            return googleAccount;
        default:
            return null;
    }
}
