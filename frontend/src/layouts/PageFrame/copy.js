import { routePublic, routePrivate } from '../../config/routes.config.ts';

// The mailbox completion reuses the same localized confirmation as account email change.
export const pageCopyKey = page => page === routePublic.emailChangeSentMailbox.id ? routePrivate.changeEmailSent.id : page;
