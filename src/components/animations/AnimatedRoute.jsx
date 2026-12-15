import React, { useId } from "react";
import { Plane } from "lucide-react";
import gsap from "gsap";
import useHeroAnimation, { useMotionState } from "../../hooks/useHeroAnimation";
export default function AnimatedRoute() {
  const id = useId();
  const ref = useHeroAnimation((svg) => {
    const path = svg.querySelector("mask path"),
      plane = svg.querySelector("g"),
      length = path.getTotalLength(),
      t = { s: 0 };
    const draw = () => {
      const p = path.getPointAtLength(t.s),
        n = path.getPointAtLength(t.s + 1);
      path.setAttribute("stroke-dashoffset", length - t.s);
      plane.setAttribute(
        "transform",
        "translate(" +
          p.x +
          " " +
          p.y +
          ") rotate(" +
          (45 + (Math.atan2(n.y - p.y, n.x - p.x) * 180) / Math.PI) +
          ")",
      );
    };
    path.setAttribute("stroke-dasharray", length);
    draw();
    return gsap
      .timeline({ repeat: -1, repeatDelay: 8 })
      .to(t, {
        s: length - 0.1,
        duration: 2.5,
        onUpdate: draw,
        ease: "power1.inOut",
      })
      .to(svg, { opacity: 0, duration: 0.35 }, 9)
      .set(t, { s: 0, onUpdate: draw })
      .to(svg, { opacity: 1, duration: 0.15 });
  });
  const d = "M2 43 Q85 69 75 28 C67 4 37 53 84 40 Q108 34 132 16";
  return (
    <svg
      key={String(useMotionState().reduced)}
      ref={ref}
      aria-hidden="true"
      viewBox="0 0 155 60"
    >
      <mask id={id}>
        <path stroke="white" d={d} fill="none" strokeWidth="5" />
      </mask>
      <path
        d={d}
        stroke="white"
        strokeDasharray="5 5"
        fill="none"
        strokeWidth="2"
        mask={"url(#" + id + ")"}
      />
      <g transform="translate(132 16)">
        <Plane x="-14" y="-14" width="28" height="28" fill="white" />
      </g>
    </svg>
  );
}
