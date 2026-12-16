import React, { useMemo, useRef, useState } from "react";
import { Globe2, ArrowRight } from "lucide-react";
import { fresh, product, useApp, img } from "../../../model";
import Stage from "../camera/Stage";
import { AddStop } from "../effects/TripPlanner";
import { useMotionState } from "../../hooks/useHeroAnimation";

const countries = [
  ["Switzerland", "Switzerland"],
  ["UAE", "Dubai"],
  ["Maldives", "Maldives"],
  ["Japan", "Japan"],
  ["France", "Paris"],
  ["Singapore", "Singapore"],
];
export default function TravelAtlas() {
  const { db, nav, search, money, go } = useApp();
  const [selected, set] = useState("Maldives");
  const { lite, off } = useMotionState();
  const pins = useRef(null);
  const places = useMemo(
    () =>
      countries.flatMap(([country, city]) => {
        const c = db.Destinations.find((c) => c.name === city);
        if (!c || !Number.isFinite(+c.lat) || !Number.isFinite(+c.lng))
          return [];
        return [{ ...c, country, point: [+c.lat, +c.lng] }];
      }),
    [db.Destinations],
  );
  const place = places.find((c) => c.name === selected) || places[0];
  const routes = useMemo(
    () => places.map((c) => [[28.61, 77.21], c.point]),
    [places],
  );
  if (!place) return null;
  const q = fresh(3, place.name);
  const markers = (flat) =>
    places.map((c) => (
      <button
        type="button"
        key={c.name}
        className="atlas-pin"
        data-place={c.name}
        title={c.country}
        aria-label={"Packages in " + c.country}
        aria-pressed={c === place}
        style={
          flat
            ? {
                left: 50 + (c.lng - 60) / 1.8 + "%",
                top: 50 - c.lat / 1.8 + "%",
              }
            : undefined
        }
        onClick={() => set(c.name)}
      >
        <i />
      </button>
    ));
  return (
    <section className="chapter atlas-trip">
      <div className="globe-pick">
        <Stage
          type="earth"
          className="world"
          focus={place.point}
          routes={routes}
          markers={pins}
        >
          <div className="mini-earth selectable">{markers(true)}</div>
        </Stage>
        {!lite && !off && (
          <div className="geo-pins" ref={pins}>
            {markers(false)}
          </div>
        )}
        <small>
          Choose a marker<span className="drag-globe"> or drag to rotate</span>
        </small>
      </div>
      <div className="atlas-copy">
        <div className="overline">
          <Globe2 /> International trips
        </div>
        <h2>Beyond borders</h2>
        <div className="fares">
          {places.map((c) => (
            <button
              key={c.country}
              aria-pressed={c === place}
              onClick={() => set(c.name)}
            >
              {c.country}
            </button>
          ))}
        </div>
        <div className="country-packages" key={place.name} aria-live="polite">
          <div className="atlas-destination">
            <img loading="lazy" alt="" src={img(place.img, 640)} />
            <span>
              <small>Holiday packages</small>
              <b>{place.name}</b>
            </span>
            <button onClick={() => nav("/explore/" + place.name)}>
              Discover <ArrowRight size={16} />
            </button>
          </div>
          {db["Holiday Packages"].slice(0, 2).map((item, i) => {
            const p = product(q, i, db);
            return (
              <button
                className="country-fare"
                key={i}
                onClick={() => go("details/" + i, p)}
              >
                <span>
                  {item.name} · {p.duration}
                </span>
                <b>{money(p.price)}</b>
                <ArrowRight size={16} />
              </button>
            );
          })}
        </div>
        <div className="atlas-actions">
          <button onClick={() => search(q)}>
            All packages <ArrowRight size={17} />
          </button>
          <AddStop name={place.name} />
        </div>
      </div>
    </section>
  );
}
