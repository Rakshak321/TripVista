import React, { useEffect, useState } from "react";
import { MapPin, ChevronLeft, ChevronRight } from "lucide-react";
import { MotionState, useMotionState } from "../../hooks/useHeroAnimation";
import { heroConfig } from "../../data/heroConfig";
import HeroBackground from "./HeroBackground";
import AnimatedHeading from "./AnimatedHeading";
import { fresh } from "../../../model";
import { Engine } from "../../../Search";
import { CinemaControls } from "../../cinematic/audio/SoundToggle";
import useSceneVisibility from "../../hooks/useSceneVisibility";
const places = [
  "The Himalayas",
  "By the pool",
  "Woodland retreat",
  "Island coast",
  "Alpine valley",
  "Highland pass",
  "City lights",
  "Balloon valley",
  "International terminal",
  "Earth from orbit",
];
const views = [0, 3, 2, 6, 1, 4, 5, 7, 8, 9];
export default function DynamicHero({ initial, lang }) {
  const [q, Q] = useState(() => initial || fresh()),
    [scene, show] = useState(q.k),
    [chosen, pick] = useState(false);
  const parent = useMotionState(),
    [ref, visible] = useSceneVisibility(),
    paused = parent.paused || !visible;
  const index = views.indexOf(scene);
  useEffect(() => {
    parent.setScene(scene);
  }, [scene]);
  const hero = heroConfig[scene];
  const change = (v) => Q((prev) => (typeof v === "function" ? v(prev) : v));
  return (
    <MotionState.Provider value={{ ...parent, paused }}>
      <div
        ref={ref}
        className={"hero-stage" + (paused ? " paused" : "")}
        data-category={q.k}
      >
        <HeroBackground hero={hero} />
        <div className="feature">
          <div className="headline">
            <div className="overline">
              <i />
              Experience the journey before you travel
            </div>
            <AnimatedHeading
              hero={heroConfig[q.k]}
              lang={lang}
              chosen={chosen}
            />
          </div>
          <div className="scene-dots">
            {views.map((id, i) => (
              <button
                key={id}
                aria-label={"Show " + places[id]}
                aria-pressed={index === i}
                onClick={() => show(id)}
              />
            ))}
          </div>
          <div className="scene-tools">
            <span key={scene} className="place-label">
              <MapPin size={16} />
              {places[scene]}
            </span>
            <div className="scene-change">
              <button
                aria-label="Previous scene"
                onClick={() => show(views[(index + 9) % 10])}
              >
                <ChevronLeft />
              </button>
              <span>
                <b>{String(index + 1).padStart(2, "0")}</b> / 10
              </span>
              <button
                aria-label="Next scene"
                onClick={() => show(views[(index + 1) % 10])}
              >
                <ChevronRight />
              </button>
            </div>
            <CinemaControls />
          </div>
        </div>
        <Engine
          q={q}
          Q={change}
          onCategory={(k) => {
            show(k);
            pick(true);
          }}
        />
      </div>
    </MotionState.Provider>
  );
}
