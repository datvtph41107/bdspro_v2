import { pageFrameCopy as copy } from '../../content/layout/PageFrame.js';
import React, { useEffect } from 'react';
import { localMailbox } from '../../config/runtime.js';
import { pageTitles, simplePages, pages } from '../../routes/pages.js';
export default function PageFrame({page,signedInWorkspace,notice,failure,connection,selection,children}) {
  const [title,subtitle] = pageTitles[page];
  const simplePage = simplePages.includes(page);
  useEffect(() => { document.title = title + ' | BDSPro'; }, [title]);
  return (
        <div className={signedInWorkspace ? 'workspace-page' : simplePage ? 'auth-card signup-card' : page === 'onboarding' ? 'auth-card onboarding-card' : 'auth-card'}>
          {!signedInWorkspace && !simplePage && page !== 'onboarding' && <p className="eyebrow">{copy.bdspro_identity}</p>}
          {pages[page]?.feature!=='teams'&&<><h2>{title}</h2>{subtitle && <p className="subtitle">{subtitle}</p>}</>}
          {notice && <div className="notice" role="status">{notice}</div>}
          {failure && <div className="error" role="alert">{failure}</div>}
          {connection === 'unavailable' && selection && <div className="error" role="status">{copy.cannot_verify_session_right_now}</div>}
          {children}
          {!signedInWorkspace && localMailbox && page !== 'register' && <p className="local-note">{copy.chi_dung_moi_truong_local}</p>}
        </div>
  );
}
