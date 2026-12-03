import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const duration = 4000;
const motionPreference = '(prefers-reduced-motion: reduce)';

// The progress animation is the only rotation clock. Selecting a scene
// restarts its full interval without disabling autoplay.
export function useSceneController(count, blocked) {
  const region = useRef(null);
  const progress = useRef(null);
  const clock = useRef(null);
  const [active, setActive] = useState(0);
  const supported = typeof Element.prototype.animate === 'function';
  const [reduced, setReduced] = useState(() => window.matchMedia(motionPreference).matches);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(() => !document.hidden);
  const [inspecting, setInspecting] = useState(false);
  const rotation = supported && !reduced && count > 1;
  const playing = rotation && !blocked && visible && foreground && !inspecting;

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
    if (!rotation || !node) return;
    const animation = node.animate(
      [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
      { duration, fill: 'both', easing: 'linear' },
    );
    animation.pause();
    clock.current = animation;
    animation.onfinish = () => {
      if (clock.current !== animation || animation.playState !== 'finished') return;
      setActive(index => (index + 1) % count);
    };
    return () => {
      animation.onfinish = null;
      animation.cancel();
      if (clock.current === animation) clock.current = null;
    };
  }, [active, count, rotation]);

  useLayoutEffect(() => {
    if (playing) clock.current?.play();
    else clock.current?.pause();
  }, [active, playing]);

  function select(index) {
    if (index === active) {
      if (clock.current) {
        clock.current.currentTime = 0;
        if (playing) clock.current.play();
      }
      return;
    }
    if (clock.current) {
      clock.current.onfinish = null;
      clock.current.pause();
    }
    setActive(index);
  }

  // Inspection is scoped to the artwork/caption, never the scene controls.
  function inspect(value) {
    if (value) clock.current?.pause();
    setInspecting(value);
  }

  const motion = !rotation ? 'static' : playing ? 'playing' : 'paused';
  return { region, progress, active, rotation, motion, select, inspect };
}
