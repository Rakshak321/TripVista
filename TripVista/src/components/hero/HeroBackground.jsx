import React, { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";

import SceneTransition from "../animations/SceneTransition";
import { useMotionState } from "../../hooks/useHeroAnimation";
const cache = new Map();
function preload(hero) {
  if (!hero.background) return Promise.resolve();
  if (!cache.has(hero.index)) {
    const image = new Image();
    image.src = hero.background;
    cache.set(
      hero.index,
      image.decode().catch(() => cache.delete(hero.index)),
    );
  }
  return cache.get(hero.index);
}
export default function HeroBackground({ hero }) {
  const [shown, show] = useState(hero);
  const { off } = useMotionState();
  useEffect(() => {
    let stale = false;
    Promise.all([preload(hero), hero.load().catch(() => null)]).then(() => {
      if (!stale) {
        show(hero);
      }
    });
    return () => {
      stale = true;
    };
  }, [hero]);
  return (
    <div className="sky" aria-hidden="true">
      <AnimatePresence initial={false}>
        <SceneTransition
          key={shown.index}
          hero={shown}
          target={hero.index}
          off={off}
        />
      </AnimatePresence>
    </div>
  );
}
