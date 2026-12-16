import React, { useRef, useEffect } from "react";
import * as T from "three";
import earth from "../globe/Earth";
import { journey } from "../environments/Journey";
export default function Camera({
  paused,
  high,
  type,
  focus,
  routes,
  markers,
  intro,
  preview,
  variant,
  onError,
  onReady,
}) {
  const ref = useRef(),
    target = useRef(),
    drag = useRef({ x: 0, y: 0, used: false }),
    running = useRef();
  target.current = focus;
  useEffect(() => {
    drag.current = { x: 0, y: 0, used: false };
  }, [focus?.[0], focus?.[1]]);
  useEffect(() => {
    const canvas = ref.current;
    let renderer;
    try {
      const gl = canvas.getContext("webgl2", { alpha: true, antialias: high });
      if (!gl) throw Error();
      renderer = new T.WebGLRenderer({
        canvas,
        context: gl,
        alpha: true,
        antialias: high,
      });
    } catch {
      onError();
      return;
    }
    const camera = new T.PerspectiveCamera(44, 1, 0.1, 650),
      scene = new T.Scene();
    camera.position.z = 3.55;
    const sun = new T.DirectionalLight(0xfff4dc, 3.2);
    sun.position.set(4, 6, 3);
    scene.add(sun, new T.HemisphereLight(0xccefff, 0x627891, 1.6));
    const options = {
      focus: target,
      routes,
      intro,
      high,
      type,
      preview,
      variant,
    };
    const animate =
      type === "earth"
        ? earth(scene, options)
        : journey(scene, camera, options);
    let id,
      prev = 0,
      t = 0;
    const draw = (now) => {
      if (!running.current) return;
      const delta = Math.min(60, now - prev);
      if (high || delta >= 30) {
        t += delta * 0.001;
        prev = now;
        animate(t, drag.current, camera.aspect);
        renderer.render(scene, camera);
        if (markers) animate.project?.(camera, markers.current);
      }
      id = requestAnimationFrame(draw);
    };
    const size = new ResizeObserver(() => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!h || !w) return;
      renderer.setPixelRatio(
        Math.min(
          high ? 1.5 : 1,
          devicePixelRatio,
          Math.sqrt((high ? 1300000 : 245000) / (w * h)),
        ),
      );
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    size.observe(canvas);
    const resume = () => {
      cancelAnimationFrame(id);
      if (running.current) id = requestAnimationFrame(draw);
    };
    canvas.resume = resume;
    resume();
    onReady();
    const lost = (e) => {
      e.preventDefault();
      onError();
    };
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(id);
      size.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [high, type, preview, variant, routes, intro, markers]);
  useEffect(() => {
    running.current = !paused;
    ref.current.resume?.();
  }, [paused]);
  return (
    <canvas
      ref={ref}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current.used = true;
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        drag.current.x += e.movementX * 0.016;
        drag.current.y = T.MathUtils.clamp(
          drag.current.y + e.movementY * 0.01,
          -1,
          1,
        );
      }}
    />
  );
}
