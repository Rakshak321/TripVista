import React from "react";
import { useApp } from "../../../model";
import world from "../../assets/backgrounds/world.svg";

export default function WorldRoute({ names }) {
  const { city } = useApp();
  const points = names.map((n) => {
    const c = city(n);
    return [540 + 3 * Number(c.lng), 270 - 3 * Number(c.lat)];
  });
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const mid = (a) => (Math.min(...a) + Math.max(...a)) / 2;
  const width = Math.max(
    160,
    Math.max(...xs) - Math.min(...xs) + 70,
    (Math.max(...ys) - Math.min(...ys) + 40) * 2.6,
  );
  const height = width / 2.6;
  const bounds = [mid(xs) - width / 2, mid(ys) - height / 2 - 4, width, height];
  const paths = points.slice(1).map(([x, y], i) => {
    const [a, b] = points[i];
    return (
      "M" +
      a +
      " " +
      b +
      " Q" +
      (a + x) / 2 +
      " " +
      ((b + y) / 2 - Math.min(Math.abs(x - a) * 0.27 + 6, height * 0.27)) +
      " " +
      x +
      " " +
      y
    );
  });
  return (
    <div className="route-trace">
      <svg
        role="img"
        aria-label={names.join(" to ")}
        viewBox={bounds.join(" ")}
        key={names.join("-")}
      >
        <image href={world} width="1080" height="540" opacity=".6" />
        {paths.map((d, i) => (
          <path
            key={i}
            d={d}
            stroke="#7df5ff"
            strokeWidth={width * 0.004}
            fill="none"
            pathLength={1}
            strokeDasharray="1"
            style={{ animationDelay: i * 0.14 + "s" }}
          />
        ))}
        {points.map(([x, y], i) => (
          <g key={i}>
            <circle
              cx={x}
              cy={y}
              r={width * 0.018}
              fill="#071e3d"
              stroke={i ? "#ffbc65" : "#7df5ff"}
              strokeWidth={width * 0.003}
            />
            <text
              x={x}
              y={y + width * 0.007}
              textAnchor="middle"
              fill="white"
              fontWeight="700"
              fontSize={width * 0.019}
            >
              {i || "•"}
            </text>
          </g>
        ))}
      </svg>
      <div>
        {names.map((n, i) => (
          <span key={i}>
            {i ? i + ". " : ""}
            {n}
          </span>
        ))}
      </div>
    </div>
  );
}
