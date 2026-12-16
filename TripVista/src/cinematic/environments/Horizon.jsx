import React, { useEffect, useState } from "react";
import { Sun, Moon, SunMoon } from "lucide-react";
import { useApp, saved } from "../../../model";
import Film from "./Film";

import { useMotionState } from "../../hooks/useHeroAnimation";
import useSceneVisibility from "../../hooks/useSceneVisibility";

const daylight = () => {
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18 ? "Day" : "Night";
};
export function useDaylight() {
  const [light, setLight] = saved("daylight", "Auto");
  const [local, setLocal] = useState(daylight);
  const phase = light === "Auto" ? local : light;
  useEffect(() => {
    document.documentElement.dataset.light = phase;
  }, [phase]);
  useEffect(() => {
    if (light !== "Auto") return;
    function check() {
      setLocal(daylight());
    }
    check();
    const timer = setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [light]);
  return { light, phase, setLight };
}
export function DaylightSwitch() {
  const { light, setLight, phase } = useMotionState();
  return (
    <div className="daylight-switch">
      <span>Lighting · {phase}</span>
      <div role="group" aria-label="Lighting">
        {[
          [SunMoon, "Auto"],
          [Sun, "Day"],
          [Moon, "Night"],
        ].map(([Icon, title]) => (
          <button
            key={title}
            aria-pressed={light === title}
            onClick={() => setLight(title)}
          >
            <Icon size={16} />
            {title}
          </button>
        ))}
      </div>
      <small>Auto uses daylight from 6 am to 6 pm on your device.</small>
    </div>
  );
}
function SkyRoutes() {
  return (
    <svg
      className="sky-routes"
      aria-hidden="true"
      viewBox="0 0 1440 480"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
    >
      {[
        "M-30 382 Q470 -218 1168 197 T1580 258",
        "M184 460 Q921 -145 1480 200",
        "M-80 337 Q540 46 900 444",
      ].map((d, i) => (
        <g key={i}>
          <path
            d={d}
            stroke="currentColor"
            strokeDasharray="6 9"
            strokeWidth="1.5"
          />
          <circle
            r="4"
            fill="currentColor"
            style={{
              offsetPath: 'path("' + d + '")',
              animationDelay: -i * 5 + "s",
            }}
          />
        </g>
      ))}
    </svg>
  );
}
const settings = {
  aerial: [9, 15919],
  offers: [],
  sea: [24, 51500],
  road: [20],
  resort: [5],
  rail: [1, 48925],
  air: [4, 4204],
  night: [],
  stars: [3],
};
export function Horizon({ type, children }) {
  const [photo, id] = settings[type],
    [ref, active] = useSceneVisibility("80px");
  return (
    <div
      ref={ref}
      className={"horizon zone-" + type + (active ? " in-view" : "")}
    >
      <div className="scenic-layer" aria-hidden="true">
        {photo && <Film className="zone-film" id={id} photo={photo} />}
        {["aerial", "rail"].includes(type) && <div className="valley-mist" />}
        {["air", "offers"].includes(type) && <SkyRoutes />}
        {["stars", "night"].includes(type) && <div className="stars" />}
      </div>
      {children}
    </div>
  );
}
export function PageScenery() {
  const { loc, q, city, cart, wish } = useApp();
  const path = loc.pathname;
  if (path === "/" || path.startsWith("/explore/")) return null;
  const item =
    path === "/cart" || path === "/checkout"
      ? cart[0]
      : path === "/wishlist"
        ? wish[0]
        : path.startsWith("/details") || path === "/results"
          ? q
          : null;
  const defaultPhoto =
    path === "/list-property"
      ? 17
      : path.startsWith("/account")
        ? 2
        : path.startsWith("/receipt")
          ? 3
          : 4;
  const photo = item
    ? [4, 12, 19, city(item.to).img, 1, 20, 21, 23][item.k]
    : defaultPhoto;
  return (
    <div aria-hidden="true" className="page-view">
      <Film key={photo} photo={photo} priority />
    </div>
  );
}
