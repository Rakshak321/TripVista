import { useState, useEffect } from "react";
import { saved } from "../../model";
export default function useDevicePerformance(reduced) {
  const [setting, choose] = saved("quality", "Auto");
  const [automatic, setAutomatic] = useState(() =>
    navigator.connection?.saveData ||
    navigator.deviceMemory <= 2 ||
    navigator.hardwareConcurrency <= 2
      ? "Lite"
      : matchMedia("(max-width:850px)").matches ||
          navigator.hardwareConcurrency < 6 ||
          navigator.deviceMemory <= 4
        ? "Balanced"
        : "High",
  );
  // Use sustained frame samples to back off on slow GPUs and remote desktops.
  useEffect(() => {
    if (setting !== "Auto" || reduced || automatic === "Lite") return;
    let frame,
      begin = 0,
      samples = 0;
    function sample(now) {
      if (document.hidden || document.querySelector(".earth-intro")) {
        begin = 0;
        samples = 0;
      } else if (!begin) begin = now;
      else {
        samples++;
        if (now - begin >= 1800) {
          const fps = (1000 * samples) / (now - begin);
          if (fps < 20) {
            setAutomatic("Lite");
            return;
          }
          if (fps < 38 && automatic === "High") {
            setAutomatic("Balanced");
            return;
          }
          begin = now;
          samples = 0;
        }
      }
      frame = requestAnimationFrame(sample);
    }
    frame = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(frame);
  }, [setting, reduced, automatic]);
  const quality = reduced ? "Lite" : setting === "Auto" ? automatic : setting;
  return {
    setting,
    choose,
    quality,
    lite: quality === "Lite",
    high: quality === "High",
  };
}
