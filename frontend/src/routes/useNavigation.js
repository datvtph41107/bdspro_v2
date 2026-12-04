import { useCallback, useRef, useState, useLayoutEffect } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { readRoute, pagePath, validTeamId } from './location.js';
import { teamIdParameter } from '../config/route.constants.js';
import { pages } from './pages.js';
import { routePublic, routePrivate } from '../config/routes.config.js';

// React Router owns browser history/matching. Immediate refs are needed by
// one-time proof and mutation continuations before React commits a render.
export function useNavigation(initialPage, prepare) {
  const browserLocation = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const [route,setRoute] = useState(() => ({
    page: initialPage,
    revision: 0,
    teamId: pages[initialPage]?.path?.includes(teamIdParameter) ? readRoute().teamId : null,
  }));
  const pageRef = useRef(route.page), teamIdRef = useRef(route.teamId), onBack = useRef(null);
  // Increment synchronously at every committed route change, including verification
  // transitions; explicit restarts also invalidate the old same-page instance.
  const revisionRef = useRef(0);
  const seenLocation = useRef(browserLocation.key);
  const latest = useRef({ prepare, navigate });
  latest.current = { prepare, navigate };
  const commitRoute = useCallback((next, { replace = false, teamId = null, restart = false } = {}) => {
    if (!pages[next]) next = routePublic.signIn.id;
    if (pages[next]?.path?.includes(teamIdParameter)) {
      if (!validTeamId(teamId)) { next = routePrivate.workspaces.id; teamId = null; }
    } else teamId = null;
    if (restart || next !== pageRef.current || teamId !== teamIdRef.current) {
      latest.current.prepare(next);
      pageRef.current = next;
      teamIdRef.current = teamId;
      setRoute({ page: next, teamId, revision: ++revisionRef.current });
    }
    const path = pagePath(next, teamId);
    if (location.pathname !== path || location.search || location.hash) {
      latest.current.navigate(path, { replace });
    }
  }, []);
  useLayoutEffect(() => {
    // Preserve a requested deep link while the initial selected session is restoring.
    if (pageRef.current !== routePublic.loading.id) commitRoute(pageRef.current, { replace: true, teamId: teamIdRef.current });
  }, []);
  useLayoutEffect(() => {
    if (seenLocation.current === browserLocation.key) return;
    seenLocation.current = browserLocation.key;
    if (navigationType !== 'POP') return;
    const next = readRoute(browserLocation.pathname);
    onBack.current?.(next.page, next.teamId);
  }, [browserLocation.key, navigationType]);
  return { ...route, pageRef, teamIdRef, revisionRef, commitRoute, onBack };
}
