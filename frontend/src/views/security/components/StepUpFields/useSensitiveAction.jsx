import { selectBusy } from '~/redux/slices/operation.slice.ts';
import React from 'react';
import { useSession, useAppSelector } from '~/redux/hooks.ts';
import { useStepUp } from '~/hooks/useStepUp.js';
import StepUpFields from './StepUpFields.jsx';

// Shared sensitive-account UI contract. Proof state never enters routing,
// navigation history or application-wide identity context.
export function useSensitiveAction() {
    const page = useAppSelector(state => state.navigation.page);
    const { user } = useSession();
    const busy = useAppSelector(selectBusy);
    const state = useStepUp({ page, enabled: Boolean(user) });

    const fields = state.sensitivePage ? (
        <StepUpFields
            stepUpReady={state.stepUpReady}
            stepUp={state.stepUp}
            mfaFactor={state.factor}
            mfaCode={state.code}
            setMFAFactor={state.setFactor}
            setMFACode={state.setCode}
            busy={busy}
            failed={state.failed}
            retry={state.retry}
        />
    ) : null;

    return {
        fields,
        disabled: state.stepUpDisabled,
        proof: {
            body: state.stepUpBody,
            clearCode: () => state.setCode(''),
        },
    };
}
