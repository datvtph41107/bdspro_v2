import { useLocale, renderMessage } from '../../core/i18n/index.js';
import styles from './PageFrame.module.css';
import React, { useEffect, useRef } from 'react';
import { localMailbox } from '../../config/runtime.js';
import { simplePages, pages } from '../../routes/pages.js';
export default function PageFrame({page,signedInWorkspace,notice,failure,connection,selection,children}) {
  const snapshot=useLocale();
  const copy=snapshot.resources.layout.PageFrame;
  const {title,subtitle}=snapshot.resources.routes[page]??{};
  const simplePage = simplePages.includes(page);
  const frame=useRef(null),previousPage=useRef(page);
  useEffect(()=>{
    if(previousPage.current!==page){previousPage.current=page;frame.current?.focus({preventScroll:true})}
  },[page]);
  useEffect(() => { document.title = title + ' | BDSPro'; }, [title]);
  return (
        <div ref={frame} tabIndex={-1} className={signedInWorkspace ? styles.workspacePage : [styles.authCard,page==='onboarding'?styles.onboardingCard:''].filter(Boolean).join(' ')}>
          {!signedInWorkspace && !simplePage && page !== 'onboarding' && <p className={styles.eyebrow}>{copy.bdspro_identity}</p>}
          {pages[page]?.feature!=='teams'&&<><h2>{title}</h2>{subtitle && <p className={styles.subtitle}>{subtitle}</p>}</>}
          {notice && <div className="notice" role="status">{renderMessage(notice,snapshot)}</div>}
          {failure && <div className="error" role="alert">{renderMessage(failure,snapshot)}</div>}
          {connection === 'unavailable' && selection && <div className="error" role="status">{copy.cannot_verify_session_right_now}</div>}
          {children}
          {!signedInWorkspace && localMailbox && page !== 'register' && <p className={styles.localNote}>{copy.chi_dung_moi_truong_local}</p>}
        </div>
  );
}
