import { useRef, useState, useLayoutEffect } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { readRoute, pagePath, validTeamId } from './location.js';
import { pages } from './pages.js';

// React Router owns browser history/matching. Immediate refs are needed by
// one-time proof and mutation continuations before React commits a render.
export function useNavigation(initialPage, prepare) {
  const browserLocation = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const [route,setRoute] = useState(() => ({
    page: initialPage,
    teamId: pages[initialPage]?.path?.includes(':teamId') ? readRoute().teamId : null,
  }));
  const pageRef = useRef(route.page), teamIdRef = useRef(route.teamId), onBack = useRef(null);
  const seenLocation = useRef(browserLocation.key);
  const latest = useRef({ prepare, navigate });
  latest.current = { prepare, navigate };
  function setPage(next, replace = false, teamId = null) {
    if (!pages[next]) next = 'login';
    if (pages[next]?.path?.includes(':teamId')) {
      if (!validTeamId(teamId)) { next = 'workspaces'; teamId = null; }
    } else teamId = null;
    if (next !== pageRef.current || teamId !== teamIdRef.current) {
      latest.current.prepare(next);
      pageRef.current = next;
      teamIdRef.current = teamId;
      setRoute({ page: next, teamId });
    }
    const path = pagePath(next, teamId);
    if (location.pathname !== path || location.search || location.hash) {
      latest.current.navigate(path, { replace });
    }
  }
  useLayoutEffect(() => {
    // Preserve a requested deep link while the initial selected session is restoring.
    if (pageRef.current !== 'loading') setPage(pageRef.current, true, teamIdRef.current);
  }, []);
  useLayoutEffect(() => {
    if (seenLocation.current === browserLocation.key) return;
    seenLocation.current = browserLocation.key;
    if (navigationType !== 'POP') return;
    const next = readRoute(browserLocation.pathname);
    onBack.current?.(next.page, next.teamId);
  }, [browserLocation.key, navigationType]);
  return { ...route, pageRef, teamIdRef, setPage, onBack };
}
