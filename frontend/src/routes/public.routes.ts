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

export const publicRoutes = [
    // Sign-in and account selection
    {
        route: routePublic.signIn,
        component: SignIn,
        layout: AuthLayout,
    },
    {
        route: routePublic.continueAccount,
        component: ContinueAccount,
        layout: AuthLayout,
    },
    {
        route: routePublic.mfaLogin,
        component: MFALogin,
        layout: AuthLayout,
    },
    {
        route: routePublic.signInTimeout,
        component: SignInTimeout,
        layout: AuthLayout,
    },

    // Registration
    {
        route: routePublic.signUp,
        component: SignUp,
        layout: AuthLayout,
    },
    {
        route: routePublic.registrationCode,
        component: RegistrationCode,
        layout: AuthLayout,
    },
    {
        route: routePublic.registrationLink,
        component: RegistrationLink,
        layout: AuthLayout,
    },
    {
        route: routePublic.registrationVerified,
        component: RegistrationVerified,
        layout: AuthLayout,
    },

    // Password recovery
    {
        route: routePublic.forgotPassword,
        component: ForgotPassword,
        layout: AuthLayout,
    },
    {
        route: routePublic.recoverySent,
        component: RecoverySent,
        layout: AuthLayout,
    },
    {
        route: routePublic.resetPassword,
        component: ResetPassword,
        layout: AuthLayout,
    },
    {
        route: routePublic.resetSuccess,
        component: ReturnToSignIn,
        layout: AuthLayout,
    },

    // Mailbox verification
    {
        route: routePublic.emailChangeAuthorize,
        component: MailboxChangeEmail,
        layout: AuthLayout,
    },
    {
        route: routePublic.emailChangeSentMailbox,
        component: MailboxEmailSent,
        layout: AuthLayout,
    },
    {
        route: routePublic.emailChangeVerify,
        component: MailboxChangeEmail,
        layout: AuthLayout,
    },

    // Identity change confirmations
    {
        route: routePublic.googleLinked,
        component: ReturnToSignIn,
        layout: AuthLayout,
    },
    {
        route: routePublic.googleUnlinked,
        component: ReturnToSignIn,
        layout: AuthLayout,
    },
    {
        route: routePublic.emailChanged,
        component: ReturnToSignIn,
        layout: AuthLayout,
    },
    {
        route: routePublic.passwordChanged,
        component: ReturnToSignIn,
        layout: AuthLayout,
    },

    // Startup / session restoration
    {
        route: routePublic.loading,
        component: Loading,
        layout: AuthLayout,
    },
] satisfies RouteBinding[];
