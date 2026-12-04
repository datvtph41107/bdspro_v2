import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export const sceneDuration = 4000;
const motionPreference = '(prefers-reduced-motion: reduce)';

// The progress animation is the only rotation clock. Manual stop displays
// the completed scene; restarting starts a fresh interval.
export function useSceneController(count, blocked) {
  const region = useRef(null);
  const progress = useRef(null);
  const clock = useRef(null);
  const [scene, setScene] = useState({ active: 0, revision: 0 });
  const { active, revision } = scene;
  const supported = typeof globalThis.Element?.prototype?.animate === 'function';
  const [reduced, setReduced] = useState(() => window.matchMedia(motionPreference).matches);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver !== 'function');
  const [foreground, setForeground] = useState(() => !document.hidden);
  const [inspecting, setInspecting] = useState(false);
  const [stopped, setStopped] = useState(false);
  const rotation = supported && !reduced && count > 1;
  const autoplay = rotation && !stopped;
  const playing = autoplay && !blocked && visible && foreground && !inspecting;

  useEffect(() => {
    const media = window.matchMedia(motionPreference);
    function preference() {
      if (media.matches) clock.current?.pause();
      setReduced(media.matches);
    }
    function visibility() {
      if (document.hidden) clock.current?.pause();
      setForeground(!document.hidden);
    }
    media.addEventListener('change', preference);
    document.addEventListener('visibilitychange', visibility);
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
      const inView = entry.isIntersecting && entry.intersectionRatio > 0;
      if (!inView) clock.current?.pause();
      setVisible(inView);
    }) : null;
    if (region.current && observer) observer.observe(region.current);
    else if (!observer) setVisible(true);
    preference();
    visibility();
    return () => {
      observer?.disconnect();
      media.removeEventListener('change', preference);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);

  useLayoutEffect(() => {
    const node = progress.current;
    if (!autoplay || !node) return;
    const animation = node.animate(
      [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
      { duration: sceneDuration, fill: 'both', easing: 'linear' },
    );
    animation.pause();
    clock.current = animation;
    animation.onfinish = () => {
      if (clock.current !== animation || animation.playState !== 'finished') return;
      setScene(previous => previous === scene
        ? { active: (previous.active + 1) % count, revision: previous.revision + 1 }
        : previous);
    };
    return () => {
      animation.onfinish = null;
      animation.cancel();
      if (clock.current === animation) clock.current = null;
    };
  }, [scene, count, autoplay]);

  useLayoutEffect(() => {
    if (playing) clock.current?.play();
    else clock.current?.pause();
  }, [scene, playing, autoplay]);

  function select(index) {
    if (!Number.isInteger(index) || index < 0 || index >= count || blocked) return;
    const animation = clock.current;
    if (animation) {
      clock.current = null;
      animation.onfinish = null;
      animation.cancel();
    }
    setScene(previous => ({ active: index, revision: previous.revision + 1 }));
  }

  // An explicit stop persists across scene selection, visibility and focus.
  function toggleRotation() {
    if (!rotation || blocked) return;
    if (autoplay && clock.current) {
      clock.current.onfinish = null;
      clock.current.pause();
    }
    setStopped(value => !value);
  }

  // Inspection belongs to the caption, not the moving artwork or controls.
  function inspect(value) {
    if (value) clock.current?.pause();
    setInspecting(value);
  }

  const motion = !autoplay ? 'static' : playing ? 'playing' : 'paused';
  return { region, progress, active, revision, rotation, autoplay, motion, select, inspect, toggleRotation };
}
