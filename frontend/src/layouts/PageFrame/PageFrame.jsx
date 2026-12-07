import { useLocale, useResources, renderMessage } from '../../core/i18n/index.js';
import styles from './PageFrame.module.css';
import React, { useEffect, useRef } from 'react';
import { localMailbox } from '../../config/runtime.config.ts';
import { isCompactPage, isCompactFrame, hasSignupIntro } from '../AuthLayout/presentation.js';
import { pageCopyKey } from './copy.js';
import { useAppSelector } from '~/redux/hooks.ts';
import { selectNotice, selectFailure } from '~/redux/slices/operation.slice.ts';
import { selectConnection, selectSelectedSession } from '~/redux/slices/session.slice.ts';
import { selectViewPage } from '~/redux/slices/navigation.slice.ts';
import { routePrivate, routePublic } from '~/config/routes.config.ts';
// Route copy is presentation data, shared by document title and view heading.
export function usePageCopy() {
  const viewPage = useAppSelector(selectViewPage);
  const key = pageCopyKey(viewPage);
  const copy = useResources($ => $.routes[key]);
  return { ...copy, resourceKey: 'routes.' + key };
}

export function PageFeedback() {
  const snapshot = useLocale();
  const copy = snapshot.resources.layout.PageFrame;
  const notice=useAppSelector(selectNotice);
  const failure=useAppSelector(selectFailure);
  const connection=useAppSelector(selectConnection);
  const hasSelection=useAppSelector(state=>Boolean(selectSelectedSession(state)));
  return <>
    {notice && <div className="notice" role="status">{renderMessage(notice,snapshot)}</div>}
    {failure && <div className="error" role="alert">{renderMessage(failure,snapshot)}</div>}
    {connection === 'unavailable' && hasSelection && <div className="error" role="status">{copy.cannot_verify_session_right_now}</div>}
  </>;
}

export default function PageFrame({page,signedInWorkspace,children,after}) {
  const copy=useResources($ => $.layout.PageFrame);
  const copyKey = pageCopyKey(page);
  const title = useResources($ => $.routes[copyKey]?.title);
  const simplePage = isCompactPage(page);
  const frame=useRef(null),previousPage=useRef(page);
  useEffect(()=>{
    if(previousPage.current!==page){previousPage.current=page;frame.current?.focus({preventScroll:true})}
  },[page]);
  // Auth feature stages own their title; other pages use route copy.
  useEffect(() => {
    if (![routePublic.forgotPassword.id, routePublic.signIn.id, routePrivate.switchAccount.id, routePublic.signUp.id, routePublic.registrationLink.id, routePrivate.changeEmail.id, routePrivate.changeEmailMailbox.id, routePublic.emailChangeAuthorize.id, routePublic.emailChangeVerify.id].includes(page)) document.title = title ? title + ' | BDSPro' : 'BDSPro';
  }, [page, title]);
  const compactAuth=!signedInWorkspace && isCompactFrame(page);
  const signup = !signedInWorkspace && hasSignupIntro(page);
  const card=(
        <div ref={frame} tabIndex={-1} data-page={import.meta.env.DEV ? page : undefined} data-signup={signup || undefined} className={signedInWorkspace ? styles.workspacePage : [styles.authCard,compactAuth?styles.compactAuth:'',page===routePrivate.onboarding.id?styles.onboardingCard:''].filter(Boolean).join(' ')}>
          {!signedInWorkspace && (!simplePage || signup) && !compactAuth && page !== routePrivate.onboarding.id && <p className={styles.eyebrow}>{copy.bdspro_identity}</p>}
          {children}
          {!signedInWorkspace && localMailbox && !compactAuth && <p className={styles.localNote}>{copy.chi_dung_moi_truong_local}</p>}
        </div>
  );
  // Auth navigation is independent of the compact card presentation.
  if (!signedInWorkspace && (compactAuth || after)) {
    return <div className={styles.authFrame}>{card}{after && <nav className={styles.authLinks}>{after}</nav>}</div>;
  }
  return card;
}
