import React, { useEffect } from 'react';
import { localMailbox } from '../config/runtime.js';
import { pageTitles, simplePages, pages } from '../routes/pages.js';
export default function PageFrame({page,signedInWorkspace,notice,failure,connection,selection,children}) {
  const [title,subtitle] = pageTitles[page];
  const simplePage = simplePages.includes(page);
  useEffect(() => { document.title = title + ' | BDSPro'; }, [title]);
  return (
        <div className={signedInWorkspace ? 'workspace-page' : simplePage ? 'auth-card signup-card' : page === 'onboarding' ? 'auth-card onboarding-card' : 'auth-card'}>
          {!signedInWorkspace && !simplePage && page !== 'onboarding' && <p className="eyebrow">BDSPro Identity</p>}
          {pages[page]?.feature!=='teams'&&<><h2>{title}</h2>{subtitle && <p className="subtitle">{subtitle}</p>}</>}
          {notice && <div className="notice" role="status">{notice}</div>}
          {failure && <div className="error" role="alert">{failure}</div>}
          {connection === 'unavailable' && selection && <div className="error" role="status">Cannot verify session right now. Check your connection. This is not a sign-out.</div>}
          {children}
          {!signedInWorkspace && localMailbox && page !== 'register' && <p className="local-note">Chỉ dùng môi trường local. Không nhập mật khẩu production hoặc chia sẻ token phiên.</p>}
        </div>
  );
}
