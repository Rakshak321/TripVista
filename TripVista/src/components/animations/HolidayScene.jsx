import React from "react";
import { Lagoon, Palm } from "./HotelScene";
import { Balloon } from "./AdventureScene";
export default function HolidayScene() {
  return (
    <>
      <div className="sundown" />
      <Palm />
      <Lagoon />
      <Balloon />
      <svg className="sail" viewBox="0 0 80 80">
        <path d="M40 4L38 62H4Q29 41 40 4" fill="#fffbed" />
        <path d="M43 12L46 61H74Q55 42 43 12" fill="#f4b27c" />
        <path d="M41 4V69" stroke="#263757" strokeWidth="2" />
        <path d="M6 65H78L66 75H14Z" fill="#182d4c" />
        <path d="M1 74H80L70 76H12Z" fill="white" />
      </svg>
    </>
  );
}
