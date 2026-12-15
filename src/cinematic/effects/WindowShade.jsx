import React, { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Film from "../environments/Film";
import { useMotionState } from "../../hooks/useHeroAnimation";
const views = [
  [4204, 4, "Above the clouds"],
  [14016, 3, "Snow peaks"],
  [4692, 24, "Island skies"],
  [44496, 11, "Sunset"],
  [20211, 15, "City lights"],
];
export default function WindowShade() {
  const [n, set] = useState(0),
    [level, lower] = useState(8),
    windowRef = useRef(),
    { paused } = useMotionState();
  const [id, photo, label] = views[n];
  useEffect(() => {
    if (paused || level >= 95) return;
    let timer = setTimeout(() => set((n + 1) % 5), 10000);
    return () => clearTimeout(timer);
  }, [paused, n, level]);
  const move = (e) => {
    const box = windowRef.current.getBoundingClientRect();
    lower(
      Math.min(
        100,
        Math.max(7, Math.round((100 * (e.clientY - box.y)) / box.height)),
      ),
    );
  };
  return (
    <div className="air-window">
      <div ref={windowRef} className="porthole">
        <Film key={id} id={id} photo={photo} />
        <div
          className="shade"
          style={{ height: level + "%" }}
          role="slider"
          aria-label="Window shade"
          tabIndex={0}
          aria-valuemin={7}
          aria-valuemax={100}
          aria-valuenow={level}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            move(e);
          }}
          onPointerMove={(e) =>
            e.currentTarget.hasPointerCapture(e.pointerId) && move(e)
          }
          onKeyDown={(e) => {
            if (["ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              lower(
                Math.max(
                  7,
                  Math.min(100, level + (e.key === "ArrowDown" ? 10 : -10)),
                ),
              );
            }
          }}
        />
      </div>
      <div className="line">
        <button aria-label="Previous window" onClick={() => set((n + 4) % 5)}>
          <ChevronLeft />
        </button>
        {label}
        <button aria-label="Next window" onClick={() => set((n + 1) % 5)}>
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
