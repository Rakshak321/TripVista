import React from "react";
import { KeyRound } from "lucide-react";
export function Palm({ side = "left" }) {
  return (
    <svg className={"fronds " + side} viewBox="0 0 202 342">
      <path fill="currentColor" d="M11 342Q45 185 98 80Q36 164 -10 342" />
      <g className="sway">
        {[-173, -140, -108, -69, -37, 0, 32, 61].map((deg, i) => (
          <g
            key={deg}
            transform={
              "translate(96 81) rotate(" +
              deg +
              ") scale(" +
              (i % 2 ? 0.8 : 1) +
              ")"
            }
          >
            <path
              d="M0 0Q58-54 102 19Q85-2 75 3L66-8L69 3L55-6L62 3L46 0L38-9L41 0L23-1L11-4Z"
              fill="currentColor"
            />
            {Array.from({ length: 15 }, (_, j) => (
              <path
                key={j}
                d={
                  "M" +
                  (13 + j * 5) +
                  " " +
                  (Math.pow((j - 6) / 3, 2) * 3 - 11) +
                  "l16 20-20-18"
                }
                fill="currentColor"
              />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}
export function Lagoon() {
  return (
    <div className="lagoon">
      {[0, 1, 2].map((n) => (
        <i key={n} />
      ))}
    </div>
  );
}
export function Lodge({ villa = false }) {
  return (
    <svg className="lodge" viewBox="0 0 245 143">
      <path
        d={villa ? "M4 42L88 3L187 42H171V140H12V42Z" : "M0 16L204 30V143H0Z"}
        fill="#10243bed"
      />
      <path
        d={
          villa ? "M1 43L88 3L187 43" : "M0 15L214 30M0 54L210 65M0 96L205 100"
        }
        fill="none"
        stroke="#c9ab8e"
        strokeWidth="3"
      />
      {Array.from({ length: villa ? 5 : 24 }, (_, i) => (
        <g
          key={i}
          transform={
            "translate(" +
            (villa ? 20 + i * 29 : 6 + (i % 8) * 24) +
            " " +
            (villa ? 72 : 23 + Math.floor(i / 8) * 39 + (i % 8) * 1.5) +
            ")"
          }
        >
          <rect fill="#436179" width="17" height={villa ? 56 : 24} />
          <rect
            className="pane"
            width="17"
            height={villa ? 56 : 24}
            style={{ animationDelay: -((i * 2.17) % 6) + "s" }}
          />
          <path d="M8 0V24" stroke="#253447" />
        </g>
      ))}
      {villa && (
        <>
          <path fill="#1f3447" d="M70 140V69H105V140Z" />
          <circle className="lamp" cx="87" cy="62" r="4" fill="#ffe281" />
        </>
      )}
    </svg>
  );
}
export default function HotelScene() {
  return (
    <>
      <div className="sundown" />
      <Lodge />
      <Lagoon />
      <Palm side="right" />
      <KeyRound className="key-turn" />
    </>
  );
}
