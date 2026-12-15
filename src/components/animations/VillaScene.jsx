import React from "react";
import { Lodge } from "./HotelScene";
import { Birds } from "./AnimatedClouds";
export default function VillaScene() {
  return (
    <>
      <Lodge villa />
      <Birds />
      <svg className="canopy" viewBox="0 0 190 315">
        <g className="sway" fill="#193834">
          <path d="M185 315L146 59L196 258V315" />
          {Array.from({ length: 48 }, (_, i) => (
            <circle
              key={i}
              cx={95 + Math.sin(i * 17) * 70}
              cy={86 + Math.cos(i * 21) * 58}
              opacity=".85"
              r={17 + (i % 17)}
            />
          ))}
        </g>
      </svg>
      <div className="leaves">
        {Array.from({ length: 9 }, (_, i) => (
          <i
            key={i}
            style={{
              right: ((i * 17) % 105) + "%",
              animationDelay: -i * 1.7 + "s",
            }}
          />
        ))}
      </div>
    </>
  );
}
