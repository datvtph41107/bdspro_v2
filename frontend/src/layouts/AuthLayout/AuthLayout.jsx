import { routePublic } from '~/config/routes.config.js';
import React, { lazy, useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { providerForPage } from '~/app/authentication/providers.js';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import { useVerification } from '~/app/authentication/verification.js';
import RuntimeBoundary from '~/components/ui/RuntimeBoundary/index.js';
import { Anchor } from '~/components/ui/Anchor/index.js';
import LanguageSetting from '~/components/preferences/LanguageSetting/index.js';
import { useHealth } from '~/hooks/useHealth.js';
import { localMailbox, localMailboxURL } from '~/config/runtime.js';
import { hasSignupIntro, isCompactFrame } from './presentation.js';
import styles from './AuthLayout.module.css';
import PageFrame, { PageFeedback } from '~/layouts/PageFrame/index.js';
import { useSelector } from 'react-redux';
import { useSessionCandidates } from '~/redux/hooks.js';
import { selectSelectedSession, selectExpired } from '~/redux/slices/session.slice.js';
import { selectBusy } from '~/redux/slices/operation.slice.js';
import { sessionKey } from '~/core/session/session-store.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions } from '~/app/context.js';

const ProductShowcase = lazy(() => import('./ProductShowcase/index.js'));

function reportShowcaseFailure() {
  // Static diagnostic only; never log form values, route URLs or exception payloads.
  console.warn('[BDSPro] Signup product showcase unavailable');
}

// CSS owns the responsive layout. Observe the actual rendered slot rather
// than duplicating its breakpoint in JavaScript. A display:none slot never
// mounts the optional feature, so React.lazy never requests its chunk.
function ShowcaseSlot({ blocked }) {
    const slot = useRef(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const element = slot.current;
        if (!element) return;

        function measure() {
            const { width, height } = element.getBoundingClientRect();
            setVisible(width > 0 && height > 0);
        }

        measure();
        if (typeof ResizeObserver === 'function') {
            const observer = new ResizeObserver(measure);
            observer.observe(element);
            return () => observer.disconnect();
        }

        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
    }, []);

    return (
        <div ref={slot} className={styles.showcase}>
            {visible && (
                <RuntimeBoundary fallback={null} errorFallback={null} onFailure={reportShowcaseFailure}>
                    <ProductShowcase blocked={blocked} />
                </RuntimeBoundary>
            )}
        </div>
    );
}

// Readiness is a local-development footer concern, not an auth state.
function AuthFooter({blocked,compactBrand}) {
  const health=useHealth(localMailbox);
  const copy=useResources($ => $.layout.AuthLayout);
  const pageFrameText=useResources($ => $.layout.PageFrame);
  return <footer className={styles.footer} inert={blocked}>
      <LanguageSetting compact busy={blocked}/>
      <span>{copy.bdspro_2}</span>
      {localMailbox && <><span className={styles.version}>{copy.local_development}</span>
        <div className={styles.system}><span className={[styles.dot,styles[health]].filter(Boolean).join(' ')}></span>{copy.backend}{health === 'ready' ? copy.ready : health === 'checking' ? copy.checking : copy.unavailable}</div>
        <Anchor href={localMailboxURL} target="_blank" rel="noreferrer">{copy.open_mailpit}</Anchor>{compactBrand&&<small className={styles.footerNote}>{pageFrameText.chi_dung_moi_truong_local}</small>}</>}
    </footer>;
}

export default function AuthLayout() {
  const signInText = useResources($ => $.auth.SignIn);
  const { viewPage: page, displayPage, revision, navigate } = useNavigation();
  const selectionKey = useSelector(state => sessionKey(selectSelectedSession(state)));
  const { available } = useSessionCandidates();
  const { openAccountChooser } = useSessionActions();
  const busy = useSelector(selectBusy);
  const expired = useSelector(selectExpired);
  const links = page === routePublic.signIn.id ? <>
    <Button variant="link" disabled={busy} onClick={() => navigate(routePublic.signUp.id)}>{signInText.create_account}</Button>
    {available.length > 0 && <Button variant="link" disabled={busy} onClick={openAccountChooser}>{signInText.backToAccounts}</Button>}
  </> : null;
  const verification = useVerification();
  const provider = providerForPage(page);
  const Provider = provider?.Component;
  const outlet = <RuntimeBoundary key={JSON.stringify([page, selectionKey, revision])} beforeFallback={<PageFeedback/>}><Outlet/></RuntimeBoundary>;
  const content = <PageFrame after={links} page={displayPage} signedInWorkspace={false}>
    {Provider ? (
      <RuntimeBoundary key={provider.entry} beforeFallback={<PageFeedback/>}>
        <Provider startup={verification.readStartup()}>{outlet}</Provider>
      </RuntimeBoundary>
    ) : outlet}
  </PageFrame>;
  const copy=useResources($ => $.layout.AuthLayout);
  const blocked=Boolean(expired);
  const registration = hasSignupIntro(displayPage);
  const compactBrand = isCompactFrame(displayPage);
  const brand = <div className={styles.brand}><span className={styles.brandMark} aria-hidden="true">{copy.b}</span>{copy.bdspro}</div>;

  return <div className={styles.shell} data-auth-page={displayPage} data-auth-frame={compactBrand?'compact':'standard'}>
    {!registration && <header className={styles.header} inert={blocked}>{compactBrand?<div className={styles.markOnly} aria-label={copy.bdspro}><span className={styles.brandMark} aria-hidden="true">{copy.b}</span></div>:brand}</header>}
    <section className={registration ? styles.registration : styles.panel} inert={blocked}>
      {registration && <aside className={styles.intro}>
        {brand}
        <h2>{copy.signupTitle}</h2>
        <ul><li>{copy.signupIdentity}</li><li>{copy.signupWorkspace}</li><li>{copy.signupTeams}</li></ul>
        <ShowcaseSlot blocked={blocked} />
      </aside>}
      {content}
    </section>
    <AuthFooter blocked={blocked} compactBrand={compactBrand}/>
  </div>;
}
