import { createContext, useContext } from 'react';
import type { ReactNode, FormEvent, Dispatch, SetStateAction } from 'react';
import type { createVerification } from './verification.ts';
import type { OperationResult, staleOperation } from '../../hooks/useAction.ts';
import type { submitRegistration, submitMFA } from '../actions/authActions.ts';
import type { submitEmailChange } from '../actions/accountActions.ts';
import type { authService } from '../../services/authService.ts';
import type { pendingRegistration } from '../../core/security/registrationProof.ts';

// Type-only dependencies preserve lazy authentication implementation boundaries.
export type AuthenticationProviderProps = {
    children: ReactNode;
    startup: ReturnType<ReturnType<typeof createVerification>['readStartup']>;
};

type CommandResult = Promise<OperationResult<unknown>> | undefined;
type RegistrationInput = Omit<Parameters<typeof submitRegistration>[0], 'address'>;
type MFAInput = Parameters<typeof submitMFA>[1];
type GoogleIntent = Parameters<typeof authService.googleStart>[0];
type GoogleStart = (intent: GoogleIntent) => Promise<unknown> | typeof staleOperation;
type StepUp = {
    body: () => Parameters<typeof submitEmailChange>[2];
    clearCode: () => void;
};

export type AuthenticationValue = {
    signInWithPassword: (password: string) => CommandResult;
    verifyFactor: (input: MFAInput) => CommandResult;
    mfaLogin: { deadline: number } | null;
    registration: {
        stage: 'form' | 'code' | 'verified';
        code: string;
        setCode: Dispatch<SetStateAction<string>>;
        challenge: Pick<NonNullable<ReturnType<typeof pendingRegistration>>, 'email' | 'expiresAt' | 'until'> | null;
        submitCode: () => CommandResult;
        check: () => CommandResult;
        verifyLink: (email: string) => CommandResult;
        resend: () => CommandResult;
    };
    register: (input: RegistrationInput) => CommandResult;
    startGoogle: GoogleStart;
    now: number;
    seconds: number;
};

export type PasswordResetValue = {
    sentAddress: string | null;
    validation: 'invalid' | 'loading' | 'valid' | 'unavailable';
    retry: () => void;
    request: (event: FormEvent) => CommandResult;
    reset: (password: string) => CommandResult;
};

export type EmailVerificationValue = {
    sent: { kind: 'mailbox' | 'verification'; address: string | null } | null;
    emailChangeLink: { id: string; email: string; available: boolean } | null;
    emailChangeAuthorization: { id: string; available: boolean } | null;
    changeEmail: (input: Parameters<typeof submitEmailChange>[1], stepUp?: StepUp) => CommandResult;
};

export type GoogleAccountValue = {
    startGoogle: GoogleStart;
    changeGoogleConnection: (password: string, stepUp: StepUp) => CommandResult;
};

export const AuthenticationContext = createContext<AuthenticationValue | null>(null);
export function useAuthentication() {
    const value = useContext(AuthenticationContext);
    if (!value) throw new Error('Authentication provider missing');
    return value;
}

export const PasswordResetContext = createContext<PasswordResetValue | null>(null);
export function usePasswordReset() {
    const value = useContext(PasswordResetContext);
    if (!value) throw new Error('Password reset provider missing');
    return value;
}

export const EmailVerificationContext = createContext<EmailVerificationValue | null>(null);
export function useEmailVerification() {
    const value = useContext(EmailVerificationContext);
    if (!value) throw new Error('Email verification provider missing');
    return value;
}

export const GoogleAccountContext = createContext<GoogleAccountValue | null>(null);
export function useGoogleAccount() {
    const value = useContext(GoogleAccountContext);
    if (!value) throw new Error('Google account provider missing');
    return value;
}
