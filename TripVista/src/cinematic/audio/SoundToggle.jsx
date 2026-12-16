import React from "react";
import {
  Volume2,
  VolumeX,
  Pause,
  Play,
  Settings2,
  Clapperboard,
  RotateCcw,
} from "lucide-react";
import { useMotionState } from "../../hooks/useHeroAnimation";
import { useApp } from "../../../model";
import { DaylightSwitch } from "../environments/Horizon";
export function SoundToggle() {
  const { sound, toggleSound } = useMotionState();
  return (
    <button
      aria-label="Ambient sound"
      aria-pressed={sound}
      title={sound ? "Mute sound" : "Enable sound"}
      onClick={toggleSound}
    >
      {sound ? <Volume2 /> : <VolumeX />}
    </button>
  );
}
export function CinemaControls() {
  const { freeze, reduced, toggleMotion } = useMotionState(),
    { M } = useApp();
  return (
    <div className="cinema-controls">
      <SoundToggle />
      {!reduced && (
        <button
          className="motion-control"
          aria-label={freeze ? "Play animations" : "Pause animations"}
          title={freeze ? "Play animations" : "Pause animations"}
          onClick={toggleMotion}
        >
          {freeze ? <Play /> : <Pause />}
        </button>
      )}
      <button
        aria-label="Experience settings"
        title="Experience settings"
        onClick={() => M(<Preferences />)}
      >
        <Settings2 />
      </button>
    </div>
  );
}
export function Preferences() {
  const { quality, setting, choose, reduced, freeze, toggleMotion, replay } =
    useMotionState();
  return (
    <div className="stack preferences">
      <h3>
        <Clapperboard /> Cinematic experience
      </h3>
      <label>
        Quality · {quality}
        <select onChange={(e) => choose(e.target.value)} value={setting}>
          {["Auto", "High", "Balanced", "Lite"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <DaylightSwitch />
      {reduced ? (
        <p>Reduced motion is enabled on your device.</p>
      ) : (
        <>
          <label>
            <input type="checkbox" checked={!freeze} onChange={toggleMotion} />{" "}
            Cinematic mode
          </label>
          <button className="blue" onClick={replay}>
            <RotateCcw size={16} /> Replay Experience
          </button>
        </>
      )}
      <div className="line">
        Ambient sound
        <SoundToggle />
      </div>
    </div>
  );
}
