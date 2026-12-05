import { decode } from '../../core/http/contract.ts';

/** @typedef {{enabled:boolean,passwordConfigured:boolean,recoveryCodesRemaining:number,enrollmentAvailable?:boolean,managementAvailable?:boolean}} MFAStatus */
export function decodeMFAStatus(data) {
  return decode(data, value => typeof value?.enabled === 'boolean' && typeof value.passwordConfigured === 'boolean' &&
    Number.isInteger(value.recoveryCodesRemaining) && value.recoveryCodesRemaining >= 0 &&
    value.recoveryCodesRemaining <= 10 && (value.enabled || value.recoveryCodesRemaining === 0) &&
    (value.enrollmentAvailable === undefined || typeof value.enrollmentAvailable === 'boolean') &&
    (value.enrollmentAvailable !== true || (!value.enabled && value.passwordConfigured)) &&
    (value.managementAvailable === undefined || typeof value.managementAvailable === 'boolean') &&
    (value.managementAvailable !== true || (value.enabled && value.passwordConfigured)));
}
