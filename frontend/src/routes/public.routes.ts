import AuthLayout from '~/layouts/AuthLayout';
import SignInTimeout from '~/views/auth/SignInTimeout';
import SignIn from '~/views/auth/SignIn';
import MFALogin from '~/views/auth/MFALogin';
import ContinueAccount from '~/views/auth/ContinueAccount';
import RecoverySent from '~/views/auth/RecoverySent';
import ResetPassword from '~/views/auth/ResetPassword';
import ReturnToSignIn from '~/views/auth/ReturnToSignIn';
import SignUp from '~/views/auth/SignUp';
import ForgotPassword from '~/views/auth/ForgotPassword';
import RegistrationCode from '~/views/auth/RegistrationCode';
import RegistrationLink from '~/views/auth/RegistrationLink';
import RegistrationVerified from '~/views/auth/RegistrationVerified';
import MailboxChangeEmail from '~/views/account/MailboxChangeEmail';
import MailboxEmailSent from '~/views/account/MailboxEmailSent';
import Loading from '~/views/auth/Loading';
import { routePublic } from '~/config/routes.config.js';
import type { RouteBinding } from './route.types.ts';

export const publicRoutes: RouteBinding[] = [
    // Sign-in and account selection
    {
        path: routePublic.signIn.renderPath,
        component: SignIn,
        layout: AuthLayout,
    },
    {
        path: routePublic.continueAccount.renderPath,
        component: ContinueAccount,
        layout: AuthLayout,
    },
    {
        path: routePublic.mfaLogin.renderPath,
        component: MFALogin,
        layout: AuthLayout,
    },
    {
        path: routePublic.signInTimeout.renderPath,
        component: SignInTimeout,
        layout: AuthLayout,
    },

    // Registration
    {
        path: routePublic.signUp.renderPath,
        component: SignUp,
        layout: AuthLayout,
    },
    {
        path: routePublic.registrationCode.renderPath,
        component: RegistrationCode,
        layout: AuthLayout,
    },
    {
        path: routePublic.registrationLink.renderPath,
        component: RegistrationLink,
        layout: AuthLayout,
    },
    {
        path: routePublic.registrationVerified.renderPath,
        component: RegistrationVerified,
        layout: AuthLayout,
    },

    // Password recovery
    {
        path: routePublic.forgotPassword.renderPath,
        component: ForgotPassword,
        layout: AuthLayout,
    },
    {
        path: routePublic.recoverySent.renderPath,
        component: RecoverySent,
        layout: AuthLayout,
    },
    {
        path: routePublic.resetPassword.renderPath,
        component: ResetPassword,
        layout: AuthLayout,
    },
    {
        path: routePublic.resetSuccess.renderPath,
        component: ReturnToSignIn,
        layout: AuthLayout,
    },

    // Mailbox verification
    {
        path: routePublic.emailChangeAuthorize.renderPath,
        component: MailboxChangeEmail,
        layout: AuthLayout,
    },
    {
        path: routePublic.emailChangeSentMailbox.renderPath,
        component: MailboxEmailSent,
        layout: AuthLayout,
    },
    {
        path: routePublic.emailChangeVerify.renderPath,
        component: MailboxChangeEmail,
        layout: AuthLayout,
    },

    // Identity change confirmations
    {
        path: routePublic.googleLinked.renderPath,
        component: ReturnToSignIn,
        layout: AuthLayout,
    },
    {
        path: routePublic.googleUnlinked.renderPath,
        component: ReturnToSignIn,
        layout: AuthLayout,
    },
    {
        path: routePublic.emailChanged.renderPath,
        component: ReturnToSignIn,
        layout: AuthLayout,
    },
    {
        path: routePublic.passwordChanged.renderPath,
        component: ReturnToSignIn,
        layout: AuthLayout,
    },

    // Startup / session restoration
    {
        path: routePublic.loading.renderPath,
        component: Loading,
        layout: AuthLayout,
    },
];
