import { useLocale, renderMessage } from '../../core/i18n/index.js';
import styles from './PageFrame.module.css';
import React, { useEffect, useRef } from 'react';
import { localMailbox } from '../../config/runtime.js';
import { isCompactPage, isCompactFrame, hasSignupIntro } from '../AuthLayout/presentation.js';
import { pageCopyKey } from './copy.js';
import { pages } from '~/routes/pages.js';
import { RouteGroup } from '~/config/route.constants.js';
import { useSelector } from 'react-redux';
import { selectNotice, selectFailure } from '~/redux/slices/operation.slice.js';
import { selectConnection, selectSelectedSession } from '~/redux/slices/session.slice.js';
import { useNavigation } from '~/routes/context.js';
import { routePrivate } from '~/config/routes.config.js';
// Route copy is presentation data, shared by document title and view heading.
export function usePageCopy() {
  const { viewPage, displayPage } = useNavigation();
  const snapshot = useLocale();
  const key = pageCopyKey(pages[viewPage]?.layout === RouteGroup.Workspace ? viewPage : displayPage);
  return { ...snapshot.resources.routes[key], resourceKey: 'routes.' + key };
}

export function PageFeedback() {
  const snapshot = useLocale();
  const copy = snapshot.resources.layout.PageFrame;
  const notice=useSelector(selectNotice);
  const failure=useSelector(selectFailure);
  const connection=useSelector(selectConnection);
  const hasSelection=useSelector(state=>Boolean(selectSelectedSession(state)));
  return <>
    {notice && <div className="notice" role="status">{renderMessage(notice,snapshot)}</div>}
    {failure && <div className="error" role="alert">{renderMessage(failure,snapshot)}</div>}
    {connection === 'unavailable' && hasSelection && <div className="error" role="status">{copy.cannot_verify_session_right_now}</div>}
  </>;
}

export default function PageFrame({page,signedInWorkspace,children,after}) {
  const snapshot=useLocale();
  const copy=snapshot.resources.layout.PageFrame;
  const copyKey = pageCopyKey(page);
  const { title } = snapshot.resources.routes[copyKey] ?? {};
  const simplePage = isCompactPage(page);
  const frame=useRef(null),previousPage=useRef(page);
  useEffect(()=>{
    if(previousPage.current!==page){previousPage.current=page;frame.current?.focus({preventScroll:true})}
  },[page]);
  useEffect(() => { document.title = title ? title + ' | BDSPro' : 'BDSPro'; }, [title]);
  const compactAuth=!signedInWorkspace && isCompactFrame(page);
  const card=(
        <div ref={frame} tabIndex={-1} data-page={import.meta.env.DEV ? page : undefined} className={signedInWorkspace ? styles.workspacePage : [styles.authCard,compactAuth?styles.compactAuth:'',page===routePrivate.onboarding.id?styles.onboardingCard:''].filter(Boolean).join(' ')}>
          {!signedInWorkspace && !simplePage && !compactAuth && page !== routePrivate.onboarding.id && <p className={styles.eyebrow}>{copy.bdspro_identity}</p>}
          {children}
          {!signedInWorkspace && localMailbox && !compactAuth && !hasSignupIntro(page) && <p className={styles.localNote}>{copy.chi_dung_moi_truong_local}</p>}
        </div>
  );
  return compactAuth?<div className={styles.authFrame}>{card}{after&&<nav className={styles.authLinks}>{after}</nav>}</div>:card;
}
