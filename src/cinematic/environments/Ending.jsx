import React from "react";
import { Link } from "react-router-dom";
import { Plane, Compass, PersonStanding, Sailboat } from "lucide-react";
import Film from "./Film";
import { useMotionState } from "../../hooks/useHeroAnimation";
export function Ending() {
  const { reduced, replay } = useMotionState();
  return (
    <>
      <Film id={44496} photo={11} />
      <Plane className="homebound" fill="white" />
      <Sailboat className="sailing" />
      <div className="wrap sunset">
        <h2>The Journey Never Really Ends.</h2>
        {!reduced && <button onClick={replay}>Replay Experience ↗</button>}
      </div>
    </>
  );
}
export function Detour() {
  return (
    <main className="detour">
      <Compass size={66} />
      <h1>Looks Like We've Taken a Detour.</h1>
      <p>404 · This page has moved or no longer exists.</p>
      <Link className="primary" to="/">
        Return Home
      </Link>
      <PersonStanding className="lost" size={65} />
    </main>
  );
}
