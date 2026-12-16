import React from "react";
import world from "../../assets/backgrounds/world.svg";
export default function CurrencyScene() {
  return (
    <>
      <div
        className="atlas"
        style={{ backgroundImage: "url(" + world + ")" }}
      />
      <svg
        className="sphere"
        viewBox="0 0 100 100"
        fill="none"
        stroke="#9aeaff"
      >
        <circle cx="50" cy="50" r="48" />
        {[0, 1, 2, 3].map((n) => (
          <ellipse
            key={n}
            style={{ animationDelay: -n * 1.6 + "s" }}
            className="meridian"
            cx="50"
            cy="50"
            rx={n * 12 + 6}
            ry="48"
          />
        ))}
        {[16, 32, 50, 68, 84].map((y) => (
          <ellipse
            key={y}
            cx="50"
            cy={y}
            rx={Math.sqrt(48 ** 2 - (50 - y) ** 2)}
            ry="6"
          />
        ))}
      </svg>
      <svg className="forex-routes" viewBox="0 0 360 106">
        <g fill="none" stroke="#7cdeff" strokeWidth="2">
          <path
            d="M18 76Q72 8 140 56T331 27M80 21Q160 90 226 76T331 27"
            strokeDasharray="6 6"
          />
        </g>
        {["₹", "$", "€", "£", "¥"].map((s, i) => (
          <g
            key={s}
            transform={
              "translate(" +
              [18, 80, 140, 226, 331][i] +
              " " +
              [76, 21, 56, 76, 27][i] +
              ")"
            }
          >
            <g className="symbol" style={{ animationDelay: -i + "s" }}>
              <circle r="16" fill="#096dd4" stroke="#8edbff" />
              <text
                textAnchor="middle"
                y="6"
                fontSize="19"
                fontWeight="600"
                fill="white"
              >
                {s}
              </text>
            </g>
          </g>
        ))}
      </svg>
    </>
  );
}
