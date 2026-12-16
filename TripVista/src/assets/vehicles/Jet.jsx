import React, { useId } from "react";
export default function Jet() {
  const id = useId(),
    paint = (n) => "url(#" + id + n + ")";
  return (
    <svg className="airliner" viewBox="0 0 250 83">
      <defs>
        <linearGradient id={id + "shell"} x2="0" y2="1">
          <stop stopColor="white" />
          <stop offset=".48" stopColor="#eff5ff" />
          <stop offset=".77" stopColor="#a7c1dd" />
          <stop offset="1" stopColor="#637d9b" />
        </linearGradient>
        <linearGradient id={id + "fin"}>
          <stop stopColor="#0552c4" />
          <stop offset="1" stopColor="#20c9ff" />
        </linearGradient>
      </defs>
      <path fill={paint("shell")} d="M127 38L78 9 91 8 165 37Z" />
      <path fill={paint("fin")} d="M27 37L9 2 21 2Q27 2 30 6L63 35Z" />
      <path fill="#fff" d="m21 17 15 2-10 3 6 6-5-1z" />
      <path
        d="M17 34Q41 30 68 30H208Q224 30 234 40Q249 45 242 50Q233 56 202 56H96Q48 54 17 39Z"
        fill={paint("shell")}
      />
      <path
        d="M20 37Q60 48 121 48L222 53Q195 58 83 54Q46 51 20 37"
        fill={paint("fin")}
      />
      <path d="m218 34 8 1 6 5h-12zM212 34h4l1 6h-5Z" fill="#132d4f" />
      {Array.from({ length: 27 }, (_, i) => (
        <rect
          key={i}
          x={63 + 5 * i}
          y="37"
          rx="1"
          width="2.5"
          height="4"
          fill="#234875"
        />
      ))}
      {[53, 136, 201].map((x) => (
        <rect
          key={x}
          x={x}
          y="34"
          width="5.5"
          height="13"
          rx="1"
          fill="none"
          stroke="#617fa1"
          strokeWidth=".8"
        />
      ))}
      <path d="M4 46L31 36H48L14 47Z" fill="#e6f4ff" />
      <path
        d="M128 47L73 75 60 75 70 80 110 74 166 48Z"
        fill={paint("shell")}
        stroke="#8ca5c2"
      />
      <path d="m61 75-6-9 4 1 11 9" fill="#1cbfff" />
      <path d="M132 55Q150 51 161 55V67Q142 68 132 64Z" fill={paint("fin")} />
      <ellipse
        cx="161"
        cy="61"
        rx="4"
        ry="6"
        fill="#19344c"
        stroke="#d4eaff"
        strokeWidth="1.6"
      />
      <circle className="twinkle" cx="56" cy="66" r="1.8" fill="#ff5a40" />
    </svg>
  );
}
