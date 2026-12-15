import React, { useEffect, useRef } from "react";
import { Plane, ChevronsRight } from "lucide-react";
import Stage from "../camera/Stage";
import { useMotionState } from "../../hooks/useHeroAnimation";
import { img } from "../../../model";
export default function EarthIntro({ full, close }) {
  const { lite } = useMotionState(),
    ref = useRef();
  useEffect(() => {
    const skip = (e) => {
      if (
        e.type === "hashchange" ||
        e.key === "Escape" ||
        e.key === "Tab" ||
        e.type === "wheel" ||
        e.type === "touchmove"
      )
        close();
    };
    const events = ["keydown", "wheel", "touchmove", "hashchange"];
    events.forEach((k) => window.addEventListener(k, skip));
    return () => events.forEach((k) => window.removeEventListener(k, skip));
  }, []);
  return (
    <div
      ref={ref}
      className="earth-intro"
      style={{
        "--time":
          (full && !lite && !matchMedia("(max-width: 690px)").matches
            ? "5.6"
            : "2.35") + "s",
        "--view": "url(" + img(3) + ")",
      }}
      onAnimationEnd={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="stars" />
      <Stage type="earth" intro className="orbit">
        <div className="mini-earth" />
      </Stage>
      <div className="cloud-cover" />
      <div className="logo-reveal">
        <Plane fill="white" />
        TripVista<small>The World Is Waiting.</small>
      </div>
      <button onClick={close}>
        Skip Intro <ChevronsRight size={16} />
      </button>
    </div>
  );
}
