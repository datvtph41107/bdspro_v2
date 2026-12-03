import { useEffect, useRef, useState } from 'react';

const sceneDuration = 7000;

// Own all rotation state and external subscriptions here, not in artwork.
export function useSceneController(count, blocked) {
  const region = useRef(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(() => !document.hidden);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [motionRequested, setMotionRequested] = useState(false);
  const wantsPlay = !paused && (!reduced || motionRequested);
  const playing = wantsPlay && !blocked && visible && foreground && !hovered;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    function preference() {
      setReduced(media.matches);
      setMotionRequested(false);
      if (media.matches) setPaused(true);
    }
    function visibility() { setForeground(!document.hidden); }
    media.addEventListener('change', preference);
    document.addEventListener('visibilitychange', visibility);
    const node = region.current;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting && entry.intersectionRatio > 0);
    });
    if (node) observer.observe(node);
    visibility();
    return () => {
      observer.disconnect();
      media.removeEventListener('change', preference);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);

  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = window.setTimeout(() => setActive(index => (index + 1) % count), sceneDuration);
    return () => window.clearTimeout(timer);
  }, [active, count, playing]);

  function select(index) {
    setPaused(true);
    setActive(index);
  }
  function toggle() {
    setPaused(wantsPlay);
    if (!wantsPlay) setMotionRequested(true);
  }
  return { region, active, playing, wantsPlay, reduced, select, toggle, setHovered, stop: () => setPaused(true) };
}
