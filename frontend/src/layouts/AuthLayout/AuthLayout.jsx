import { routePublic } from '~/config/routes.config.ts';
import React, { lazy, useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useResources } from '~/core/i18n/index.js';
import { Button } from '~/components/ui/Button/index.js';
import RuntimeBoundary from '~/components/ui/RuntimeBoundary/index.js';
import { Anchor } from '~/components/ui/Anchor/index.js';
import LanguageSetting from '~/components/preferences/LanguageSetting/index.js';
import { useHealth } from '~/hooks/useHealth.js';
import { localMailbox, localMailboxURL } from '~/config/runtime.config.ts';
import { hasSignupIntro, isCompactFrame } from './presentation.js';
import styles from './AuthLayout.module.css';
import PageFrame from '~/layouts/PageFrame/index.js';
import { useAppSelector } from '~/redux/hooks.ts';
import { selectExpired, selectSessionCandidates, selectHasRememberedAccounts } from '~/redux/slices/session.slice.ts';
import { selectBusy } from '~/redux/slices/operation.slice.ts';
import { useNavigation } from '~/routes/navigation.context.ts';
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
function AuthFooter({blocked}) {
  const { health, check } = useHealth(localMailbox);
  const copy=useResources($ => $.layout.AuthLayout);
  const pageFrameText=useResources($ => $.layout.PageFrame);
  return <footer className={styles.footer} inert={blocked}>
      <LanguageSetting compact busy={blocked}/>
      <span>{copy.bdspro_2}</span>
      {localMailbox && <><span className={styles.version}>{copy.local_development}</span>
        <div className={styles.system}>
          <Button variant="link" type="button" disabled={blocked || health === 'checking'} onClick={check}>{copy.check_backend}</Button>
          {health && <span className={styles.system} role="status"><span aria-hidden="true" className={[styles.dot,styles[health]].filter(Boolean).join(' ')}></span>{health === 'ready' ? copy.ready : health === 'checking' ? copy.checking : copy.unavailable}</span>}
        </div>
        <Anchor href={localMailboxURL} target="_blank" rel="noreferrer">{copy.open_mailpit}</Anchor><small className={styles.footerNote}>{pageFrameText.chi_dung_moi_truong_local}</small></>}
    </footer>;
}

/** @param {{ children?: import('react').ReactNode }} [props] */
export default function AuthLayout({ children } = {}) {
  const signInText = useResources($ => $.auth.SignIn);
  const { viewPage: page, navigate } = useNavigation();
  const { available, candidateUnavailable } = useAppSelector(selectSessionCandidates);
  const hasRemembered = useAppSelector(selectHasRememberedAccounts);
  const hasCandidates = hasRemembered || available.length > 0 || candidateUnavailable;
  const { openAccountChooser } = useSessionActions();
  const busy = useAppSelector(selectBusy);
  const expired = useAppSelector(selectExpired);
  const isSignIn = page === routePublic.signIn.id;
  const canReturnToAccounts = hasCandidates && (isSignIn || page === routePublic.signUp.id);
  const links = isSignIn || canReturnToAccounts ? <>
    {isSignIn && <Button type="button" variant="link" disabled={busy} onClick={() => navigate(routePublic.signUp.id)}>{signInText.create_account}</Button>}
    {canReturnToAccounts && <Button type="button" variant="link" disabled={busy} onClick={openAccountChooser}>{signInText.backToAccounts}</Button>}
  </> : null;
  const content = <PageFrame after={links} page={page} signedInWorkspace={false}>
    {children ?? <Outlet />}
  </PageFrame>;
  const copy=useResources($ => $.layout.AuthLayout);
  const blocked=Boolean(expired);
  const registration = hasSignupIntro(page);
  const compactBrand = isCompactFrame(page);
  const brand = <div className={styles.brand}><span className={styles.brandMark} aria-hidden="true">{copy.b}</span>{copy.bdspro}</div>;

  return <div className={styles.shell} data-auth-page={page} data-signup={registration || undefined} data-auth-frame={compactBrand?'compact':'standard'}>
    <header className={styles.header} inert={blocked}>{compactBrand?<div className={styles.markOnly} aria-label={copy.bdspro}><span className={styles.brandMark} aria-hidden="true">{copy.b}</span></div>:brand}</header>
    <section className={registration ? styles.registration : styles.panel} inert={blocked}>
      {registration && <aside className={styles.intro}>
        {brand}
        <h2>{copy.signupTitle}</h2>
        <ul><li>{copy.signupIdentity}</li><li>{copy.signupWorkspace}</li><li>{copy.signupTeams}</li></ul>
        <ShowcaseSlot blocked={blocked} />
      </aside>}
      {content}
    </section>
    <AuthFooter blocked={blocked}/>
  </div>;
}
