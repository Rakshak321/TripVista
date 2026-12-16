import React from "react";
export function Wheel({ x, y = 40, r = 6 }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + r / 6 + ")"}>
      <circle r="6" fill="#091625" />
      <circle r="3.9" fill="#9cb1c4" />
      <g data-wheel="true">
        {[0, 60, 120].map((n) => (
          <path
            key={n}
            transform={"rotate(" + n + ")"}
            stroke="#263b56"
            strokeWidth="1.3"
            d="M-3.5 0H3.5"
          />
        ))}
      </g>
      <circle r="1.4" fill="#edf6fd" />
    </g>
  );
}
export function Bus() {
  return (
    <svg viewBox="0 0 160 48" overflow="visible">
      <ellipse
        cx="80"
        cy="45.5"
        rx="76"
        ry="1.9"
        fill="#041429"
        opacity=".65"
      />
      <g className="suspension">
        <path d="M24 6V2H66L72 6M90 6V3H115L118 6" fill="#c0d0e3" />
        <path
          fill="url(#pearl)"
          d="M4 40V8Q4 4 11 4H138Q146 4 148 13L152 29V39Q152 43 145 43H8Q4 43 4 40"
        />
        <path fill="#016fda" d="M4 22Q36 23 69 35T152 34V42H6Z" />
        <path fill="#02c2ef" d="M4 32Q60 51 110 25Q63 58 4 35Z" />
        <path
          d="M8 8H135L132 24H8ZM138 8Q146 7 150 29H136Z"
          fill="url(#glass)"
        />
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            d={"M" + (14 + i * 15) + " 8v16"}
            stroke="#bddef3"
            strokeWidth="1.15"
          />
        ))}
        <path d="M9 9H132L130 11H8Z" fill="#91c1df" opacity=".6" />
        <rect
          x="122"
          y="13"
          width="10"
          height="27"
          fill="#162d47"
          stroke="#9fbad6"
        />
        <path stroke="#6c91aa" d="M127 14V39M10 30h8m-8 2h8m-8 2h8M138 33h8" />
        <path stroke="#132542" fill="none" d="M145 12h9v6h-2" />
        <rect x="4" y="32" width="3" height="6" fill="#ff544a" />
        <path d="M146 34H152V37H145Z" fill="#fffbd7" />
        <path fill="url(#headbeam)" d="M152 34L215 27V46L152 37Z" />
        <text x="85" y="31" fontSize="6" fill="#18548f" fontWeight="700">
          TripVista
        </text>
      </g>
      <Wheel x={24} />
      <Wheel x={40} />
      <Wheel x={113} />
    </svg>
  );
}
export function Taxi() {
  return (
    <svg viewBox="0 0 110 42" overflow="visible">
      <ellipse cx="55" cy="39" rx="50" ry="2" fill="#06182a" opacity=".6" />
      <path d="M43 9V3H57V9" fill="#ffd856" />
      <text x="44" y="7" fontSize="4" fill="#031835">
        TAXI
      </text>
      <path
        fill="url(#yellowCab)"
        d="M5 33L4 21L19 18Q32 7 43 7H56Q63 7 81 19L97 22Q105 24 106 34L101 36H8Z"
      />
      <path d="M24 18Q35 8 46 10V19ZM50 10Q61 9 75 19H50Z" fill="url(#glass)" />
      <path stroke="#b87914" fill="none" d="M48 20V33M74 20L72 33H30L26 21" />
      <path
        stroke="#183457"
        strokeWidth="2"
        strokeDasharray="3 2"
        d="M6 26H101"
      />
      <path d="M4 22H12L15 25H4" fill="#db3833" />
      <path d="M93 24H103L105 28H97" fill="#fffdea" />
      <path d="M104 25L165 15V39L104 28Z" fill="url(#headbeam)" />
      <Wheel x={21} y={32} r={7} />
      <Wheel x={85} y={32} r={7} />
    </svg>
  );
}
export function Coach({ first, last }) {
  return (
    <svg viewBox="0 0 156 42" overflow="visible">
      <path d="M0 31H156V36H0" fill="#24334a" />
      <Wheel x={18} y={36} r={4} />
      <Wheel x={30} y={36} r={4} />
      <Wheel x={120} y={36} r={4} />
      <Wheel x={132} y={36} r={4} />
      <path
        fill="url(#pearl)"
        d={
          first
            ? "M2 34V6H110Q120 6 132 15L151 26Q159 34 146 34Z"
            : last
              ? "M154 34V6H45Q26 6 3 27Q-3 34 12 34Z"
              : "M1 34V6H155V34Z"
        }
      />
      <path
        fill="#0073dc"
        d={
          first
            ? "M2 26L143 31L153 29L151 34H2Z"
            : last
              ? "M3 29L154 26V34H5Z"
              : "M1 26H155V34H1Z"
        }
      />
      <rect
        x={last ? 46 : 5}
        y="11"
        width={first || last ? 104 : 146}
        height="11"
        fill="#16344f"
        rx="2"
      />
      {Array.from({ length: first || last ? 8 : 11 }, (_, i) => (
        <rect
          key={i}
          x={(last ? 49 : 8) + 13 * i}
          y="12"
          width="10"
          height="8"
          rx="1"
          fill="url(#glass)"
        />
      ))}
      <rect
        x={last ? 144 : 6}
        y="9"
        width="8"
        height="22"
        fill="none"
        stroke="#7d99ab"
      />
      {first && (
        <>
          <path d="M116 9L126 11L141 21H130Z" fill="#0d335f" />
          <path d="M150 26L202 20V38L150 29Z" fill="url(#headbeam)" />
          <circle cx="149" cy="27" r="2" fill="#fff" />
        </>
      )}
      {last && <path d="M39 9L28 11L14 21H25Z" fill="#0d335f" />}
    </svg>
  );
}
export function Paint() {
  return (
    <svg width="0" height="0" className="absolute">
      <defs>
        {Object.entries({
          pearl: ["#fff", "#c2d7ea", "#f0f7fa"],
          glass: ["#5993b1", "#193d62", "#0d233c"],
          yellowCab: ["#fff09a", "#ffcb29", "#de8417"],
        }).map(([id, colors]) => (
          <linearGradient key={id} id={id} x2="0" y2="1">
            {colors.map((c, i) => (
              <stop key={i} offset={i / 2} stopColor={c} />
            ))}
          </linearGradient>
        ))}
        <linearGradient id="headbeam">
          <stop stopColor="#fffaad" stopOpacity=".88" />
          <stop offset="1" stopColor="#fff7b8" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}
