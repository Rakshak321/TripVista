import { createContext, useContext, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
export const MotionState = createContext({ paused: false, off: false });
export const useMotionState = () => useContext(MotionState);
// Scope every imperative animation to the owning scene and restore it on unmount.
export default function useHeroAnimation(setup, deps = []) {
  const el = useRef(null),
    timeline = useRef(null);
  const { reduced, paused } = useMotionState();
  useLayoutEffect(() => {
    if (reduced) return;
    const scope = gsap.context(() => {
      timeline.current = setup(el.current);
    }, el);
    return () => {
      scope.revert();
      timeline.current = null;
    };
  }, [reduced, ...deps]);
  useLayoutEffect(() => {
    timeline.current?.paused(paused);
  }, [paused, reduced, ...deps]);
  return el;
}
