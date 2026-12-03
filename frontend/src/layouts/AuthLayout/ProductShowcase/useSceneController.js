import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const duration = 7000;
const motionPreference = '(prefers-reduced-motion: reduce)';

// The progress animation is the rotation clock. Its finish event advances the
// scene, so the indicator cannot drift from a separate JS timer.
export function useSceneController(count, blocked) {
  const region = useRef(null);
  const progress = useRef(null);
  const clock = useRef(null);
  const [active, setActive] = useState(0);
  const supported = typeof Element.prototype.animate === 'function';
  const [reduced, setReduced] = useState(() => window.matchMedia(motionPreference).matches);
  // A manual scene is fully rendered; a paused scene retains its animation phase.
  const [mode, setMode] = useState(() => supported && !reduced ? 'auto' : 'manual');
  const rotation = mode === 'auto';
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(() => !document.hidden);
  const playing = supported && rotation && !blocked && visible && foreground && !hovered;

  useEffect(() => {
    const media = window.matchMedia(motionPreference);
    function preference() {
      setReduced(media.matches);
      if (media.matches) {
        clock.current?.pause();
        setMode('manual');
      }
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
    if (media.matches !== reduced) preference();
    visibility();
    return () => {
      observer?.disconnect();
      media.removeEventListener('change', preference);
      document.removeEventListener('visibilitychange', visibility);
    };
    // The media subscription owns subsequent preference changes.
  }, []);

  useLayoutEffect(() => {
    const node = progress.current;
    if (!supported || !node || count < 2) return;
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
  }, [active, count, supported]);

  useLayoutEffect(() => {
    if (playing) clock.current?.play();
    else clock.current?.pause();
  }, [active, playing]);

  function stop() {
    clock.current?.pause();
    setMode(previous => previous === 'auto' ? 'paused' : previous);
  }
  function select(index) {
    clock.current?.pause();
    setMode('manual');
    if (index === active && clock.current) clock.current.currentTime = 0;
    setActive(index);
  }
  function toggle() {
    if (rotation) stop();
    else if (supported) setMode('auto');
  }
  function hover(value) {
    if (value) clock.current?.pause();
    setHovered(value);
  }

  const motion = reduced || mode === 'manual' ? 'static' : playing ? 'playing' : 'paused';
  return { region, progress, active, playing, rotation, motion, reduced, supported, select, toggle, hover, stop };
}
