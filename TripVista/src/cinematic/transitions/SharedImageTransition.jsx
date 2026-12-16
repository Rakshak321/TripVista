import React, { useState } from "react";
import { flushSync } from "react-dom";
import { MapPin, Star, ArrowUpRight, Sun, Play, Pause } from "lucide-react";
import { useMotionState } from "../../hooks/useHeroAnimation";
import { useApp, product, fresh, img } from "../../../model";
import { Save } from "../../../Controls";
import { guide } from "../../config/destinations";
import { landscapes } from "../../config/cinematicScenes";
import Film from "../environments/Film";
import { AddStop } from "../effects/TripPlanner";
export function DestinationCard({ c }) {
  const { db, money, nav } = useApp(),
    { off, lite } = useMotionState(),
    [play, set] = useState(false);
  const p = product(fresh(3, c.name), 0, db),
    id = landscapes[c.name];
  function view(e) {
    const go = () => nav("/explore/" + encodeURIComponent(c.name));
    if (off || !document.startViewTransition) return go();
    e.currentTarget.querySelector(".film").style.viewTransitionName =
      "panorama";
    document.startViewTransition(() => flushSync(go));
  }
  return (
    <article
      className="postcard"
      onMouseEnter={() => set(true)}
      onPointerMove={(event) => {
        if (off || event.pointerType !== "mouse") return;
        const el = event.currentTarget,
          rect = el.getBoundingClientRect();
        el.style.setProperty(
          "--tilt-x",
          3 - (6 * (event.clientY - rect.top)) / rect.height + "deg",
        );
        el.style.setProperty(
          "--tilt-y",
          (7 * (event.clientX - rect.left)) / rect.width - 3.5 + "deg",
        );
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty("--tilt-x");
        e.currentTarget.style.removeProperty("--tilt-y");
      }}
      onMouseLeave={() => set(false)}
    >
      <button className="open-card" onClick={view}>
        <Film photo={c.img} play={play} id={id} />
        <span className="temperature" title="Illustrative temperature">
          <Sun size={16} />
          {guide(c)[0]}°C
        </span>
        <div className="card-caption">
          <span>
            <Star size={14} fill="currentColor" /> {p.rate.toFixed(1)}
          </span>
          <h3>
            {c.name} <MapPin size={20} />
          </h3>
          From {money(p.price)}
          <b>
            Explore now <ArrowUpRight size={18} />
          </b>
        </div>
      </button>
      <Save p={p} />
      <AddStop name={c.name} compact />
      {!lite && !off && id && !window.tripPhotos && (
        <button
          className="preview-tap"
          aria-label="Preview destination"
          aria-pressed={play}
          onClick={() => set(!play)}
        >
          {play ? <Pause /> : <Play />}
        </button>
      )}
    </article>
  );
}
