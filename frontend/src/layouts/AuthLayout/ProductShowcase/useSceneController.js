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
  const [reduced, setReduced] = useState(() => window.matchMedia(motionPreference).matches);
  const [rotation, setRotation] = useState(() => !reduced);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(() => !document.hidden);
  const playing = rotation && !blocked && visible && foreground && !hovered;

  useEffect(() => {
    const media = window.matchMedia(motionPreference);
    function preference() {
      setReduced(media.matches);
      if (media.matches) {
        clock.current?.pause();
        setRotation(false);
      }
    }
    function visibility() {
      if (document.hidden) clock.current?.pause();
      setForeground(!document.hidden);
    }
    media.addEventListener('change', preference);
    document.addEventListener('visibilitychange', visibility);
    const observer = new IntersectionObserver(([entry]) => {
      const inView = entry.isIntersecting && entry.intersectionRatio > 0;
      if (!inView) clock.current?.pause();
      setVisible(inView);
    });
    if (region.current) observer.observe(region.current);
    if (media.matches !== reduced) preference();
    visibility();
    return () => {
      observer.disconnect();
      media.removeEventListener('change', preference);
      document.removeEventListener('visibilitychange', visibility);
    };
    // The media subscription owns subsequent preference changes.
  }, []);

  useLayoutEffect(() => {
    const node = progress.current;
    if (!node || count < 2) return;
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
  }, [active, count]);

  useLayoutEffect(() => {
    if (playing) clock.current?.play();
    else clock.current?.pause();
  }, [active, playing]);

  function stop() {
    clock.current?.pause();
    setRotation(false);
  }
  function select(index) {
    stop();
    if (index === active && clock.current) clock.current.currentTime = 0;
    setActive(index);
  }
  function toggle() {
    if (rotation) stop();
    else setRotation(true);
  }
  function hover(value) {
    if (value) clock.current?.pause();
    setHovered(value);
  }

  return { region, progress, active, playing, rotation, reduced, select, toggle, hover, stop };
}
