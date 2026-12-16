import React from "react";
import AnimatedClouds, { Birds } from "./AnimatedClouds";
export function Balloon({ n = 0 }) {
  return (
    <svg className={"balloon balloon-" + n} viewBox="0 0 80 112">
      <path
        fill="none"
        stroke="#2a3347"
        strokeWidth="2"
        d="M28 79L35 100M52 79L45 100"
      />
      <path
        fill="currentColor"
        d="M33 88Q-6 51 3 28C13-8 68-8 77 28Q86 53 47 88Z"
      />
      <path fill="#fff1d6" d="M37 88C-5 24 23 4 40 2C61 4 83 27 43 88Z" />
      <path fill="currentColor" d="M39 88Q20 16 40 2Q60 16 41 88Z" />
      <path
        d="M3 28Q39 41 77 28M8 56Q39 70 72 56"
        stroke="#b13d2a"
        strokeWidth="4"
        fill="none"
      />
      <path fill="#1a203e" opacity=".23" d="M44 3Q90 23 40 88H48Q111 15 44 3" />
      <path fill="#603626" d="M33 99H47L45 109H35Z" />
    </svg>
  );
}
export default function AdventureScene() {
  return (
    <>
      <AnimatedClouds />
      <Birds />
      <Balloon />
      <Balloon n={1} />
      <Balloon n={2} />
      <svg className="glider" viewBox="0 0 112 80">
        <path
          d="M4 31L52 62L106 18M24 19L52 62L79 9"
          stroke="#f0fbff"
          fill="none"
        />
        <path fill="#ff8053" d="M4 31Q40-21 106 18Q42 7 4 31" />
        <path fill="#ffe6a7" d="M4 31Q49-4 106 18Q55 11 4 31" />
        <circle cx="52" cy="61" r="4" fill="#102239" />
        <path stroke="#102239" strokeWidth="5" d="M52 63L49 71L61 73" />
      </svg>
    </>
  );
}
