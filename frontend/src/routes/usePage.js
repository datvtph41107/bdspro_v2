import { useRef, useState, useEffect } from 'react';
import { readPage, writePage } from './history.js';

export function usePage(initialPage) {
  const [page, setState] = useState(initialPage);
  const pageRef = useRef(page);
  const onBack = useRef(null);
  function setPage(next, replace = false) {
    pageRef.current = next;
    setState(next);
    writePage(next, replace);
  }
  useEffect(() => {
    // A callback or direct navigation must not leave a proof in browser history.
    // Defer writing the initial URL until the selected session has been validated.
    if (pageRef.current !== 'loading') writePage(pageRef.current, true);
    function pop() { onBack.current?.(readPage()); }
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);
  return { page, pageRef, setPage, onBack };
}
