import React, { lazy, Suspense, useState } from "react";
import { useMotionState } from "../../hooks/useHeroAnimation";
import useSceneVisibility from "../../hooks/useSceneVisibility";
const Camera = lazy(() => import("./CameraController"));
export default function Stage({
  fallback,
  children,
  className = "",
  ...props
}) {
  const { high, lite, paused, off, introVisible } = useMotionState(),
    [ref, visible] = useSceneVisibility("60px"),
    [error, fail] = useState(false),
    [ready, set] = useState(false);
  const live =
    (!introVisible || props.intro) &&
    !(props.intro && matchMedia("(max-width:690px)").matches) &&
    !lite &&
    !error &&
    visible &&
    !off;
  return (
    <div
      ref={ref}
      className={"stage " + className + (live && ready ? " rendered" : "")}
    >
      {(!live || !ready) && (fallback || children)}
      {live && (
        <Suspense fallback={null}>
          <Camera
            {...props}
            paused={paused}
            high={high}
            onError={() => fail(true)}
            onReady={() => set(true)}
          />
        </Suspense>
      )}
    </div>
  );
}
