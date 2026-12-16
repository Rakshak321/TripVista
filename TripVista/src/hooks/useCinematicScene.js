import { useEffect, useState } from "react";
import useDevicePerformance from "./useDevicePerformance";
import useReducedMotion from "./useReducedMotion";
import useAudio from "../cinematic/audio/AudioManager";
export default function useCinematicScene() {
  const reduced = useReducedMotion(),
    device = useDevicePerformance(reduced);
  const [freeze, set] = useState(
      () => localStorage.getItem("tv.pause") === "yes",
    ),
    [hidden, hide] = useState(document.hidden),
    [scene, setScene] = useState(0);
  const off = reduced || freeze,
    paused = off || hidden;
  const audio = useAudio(scene, hidden);
  useEffect(() => {
    const watch = () => hide(document.hidden);
    document.addEventListener("visibilitychange", watch);
    return () => document.removeEventListener("visibilitychange", watch);
  }, []);
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("still", off);
    html.classList.toggle("frozen", paused);
    html.dataset.quality = device.quality;
    localStorage.setItem("tv.pause", freeze ? "yes" : "no");
  }, [off, paused, freeze, device.quality]);
  return {
    ...device,
    ...audio,
    hidden,
    off,
    paused,
    reduced,
    scene,
    setScene,
    freeze,
    toggleMotion: () => set((v) => !v),
  };
}
