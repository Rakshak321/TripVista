import React, { useState, useEffect } from "react";
import { img } from "../../../model";
import Film from "../environments/Film";
import { landscapes } from "../../config/cinematicScenes";
import { guide } from "../../config/destinations";
export default function PlaceSuggestions({ cities, term, value, onSelect }) {
  const matches = cities.filter((c) =>
    (c.name + " " + c.code).toLowerCase().includes(term.trim().toLowerCase()),
  );
  const [point, select] = useState(value),
    [clip, show] = useState(null);
  const c = matches.find((x) => x.name === point) || matches[0];
  useEffect(() => {
    if (!c) return;
    const timer = setTimeout(() => show(c.name), 220);
    return () => clearTimeout(timer);
  }, [c]);
  if (!c) return <small className="no-place">No matching cities</small>;
  return (
    <>
      <div className="location-preview" key={c.name}>
        <Film id={landscapes[c.name]} play={clip === c.name} photo={c.img} />
        <div>
          <b>{c.name}</b>
          <small>{guide(c)[1]}</small>
        </div>
      </div>
      {matches.map((x) => (
        <button
          key={x.name}
          className="line option-city"
          onMouseEnter={() => select(x.name)}
          onFocus={() => select(x.name)}
          onClick={() => onSelect(x.name)}
        >
          <img loading="lazy" alt="" src={img(x.img, 640)} />
          {x.name}
          <b>{x.code}</b>
        </button>
      ))}
    </>
  );
}
