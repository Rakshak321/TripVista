import React from "react";
export function Birds() {
  return (
    <svg className="birds" viewBox="0 0 140 50">
      {[0, 1, 2, 3, 4].map((n) => (
        <g
          key={n}
          transform={
            "translate(" +
            n * 27 +
            " " +
            [28, 17, 9, 26, 34][n] +
            ") scale(" +
            (1 - 0.09 * n) +
            ")"
          }
        >
          <path
            style={{ animationDelay: -n * 0.35 + "s" }}
            d="M0 0q7-1 11 5Q15-3 23-3Q15 0 11 8Q7 2 0 0"
            fill="currentColor"
          />
        </g>
      ))}
    </svg>
  );
}
export default function AnimatedClouds() {
  return (
    <div className="haze">
      {[0, 1, 2].map((n) => (
        <i key={n} />
      ))}
    </div>
  );
}
