import { protectedPages } from '../config/routes.config.ts';

type NetworkConditions = {
    visible: boolean;
    online: boolean;
    saveData?: boolean;
    effectiveType?: string;
};

// Optional static-code warming during an already-started account restore.
// Never a route admission check. Required navigation loads ignore this gate.
export function canWarmRoute(page: string, conditions: NetworkConditions): boolean {
    return protectedPages.includes(page) && conditions.visible && conditions.online &&
        !conditions.saveData && !['slow-2g', '2g', '3g'].includes(conditions.effectiveType ?? '');
}
