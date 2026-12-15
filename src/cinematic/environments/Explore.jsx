import React, { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Heart,
  Expand,
  MapPin,
} from "lucide-react";
import { fresh, product, useApp, img, cats } from "../../../model";
import { Save } from "../../../Controls";
import { Local, Card } from "../../../Listings";
import { guide } from "../../config/destinations";
import { landscapes, previewOf, films } from "../../config/cinematicScenes";
import Film from "./Film";
import { Taxi } from "../../assets/vehicles/RoadFleet";
import { AddStop } from "../effects/TripPlanner";
import Stage from "../camera/Stage";
export function Gallery({ frames, title, full = false, room }) {
  const [n, set] = useState(0),
    { M } = useApp();
  useEffect(() => {
    if (room) set(room === "Suite" ? 2 : 1);
  }, [room]);
  const [id, photo, label] = frames[n];
  return (
    <div className={"gallery" + (full ? " expanded" : "")}>
      <Film key={n} photo={photo} id={id} priority />
      <div className="gallery-tools">
        <button
          aria-label="Previous view"
          onClick={() => set((n + frames.length - 1) % frames.length)}
        >
          <ChevronLeft />
        </button>
        <span>
          {label} · {n + 1} / {frames.length}
        </span>
        <button
          aria-label="Next view"
          onClick={() => set((n + 1) % frames.length)}
        >
          <ChevronRight />
        </button>
        {!full && (
          <button
            aria-label="Expand gallery"
            onClick={() =>
              M(
                <Gallery
                  full
                  title={title}
                  frames={[...frames.slice(n), ...frames.slice(0, n)]}
                />,
              )
            }
          >
            <Expand />
          </button>
        )}
      </div>
    </div>
  );
}
export function DetailScene({ p }) {
  const { city } = useApp();
  if (p.k === 6)
    return (
      <div className="car-preview">
        <Stage type={6} variant={p.i} preview>
          <Taxi />
          <img className="banner" src={img(21)} alt="City drive" />
        </Stage>
        <small>
          <span className="rotate-car">Drag to rotate · </span>Illustrative{" "}
          {p.type}
        </small>
      </div>
    );
  const frames = [1, 2].includes(p.k)
    ? [
        [films[p.k], p.pic, "Property"],
        [4196, 12, "Room preview"],
        [47286, 17, "Suite & pool"],
        [null, 5, "After dark"],
      ]
    : [
        [
          p.k === 0 ? 27988 : p.k === 4 ? 27768 : previewOf(p) || films[p.k],
          p.pic,
          cats[p.k],
        ],
        [landscapes[p.to], city(p.to).img, p.to],
        [null, 17, "Suggested stay"],
      ];
  return <Gallery frames={frames} room={p.room} />;
}
export default function Explore() {
  const { name } = useParams(),
    { db, city, search, nav, money } = useApp(),
    c = city(name);
  const [temp, a, b, food, near, pic, second] = guide(c),
    p = product(fresh(3, name), 0, db);
  if (!db.Destinations.find((v) => v.name === name))
    return (
      <main className="body wrap">
        <Link to="/">Return home</Link>
      </main>
    );
  return (
    <main className="destination">
      <section className="panorama">
        <Film
          photo={c.img}
          id={landscapes[name]}
          style={{ viewTransitionName: "panorama" }}
          priority
        />
        <div className="wrap">
          <Link to="/">← All destinations</Link>
          <h1>{name}</h1>
          <div className="fares">
            <button className="primary" onClick={() => search(fresh(3, name))}>
              Packages from {money(p.price)} <ArrowRight />
            </button>
            <Save p={p} />
            <AddStop name={name} />
          </div>
        </div>
      </section>
      <div className="wrap body">
        <section className="right">
          <div className="stack">
            <h2>Three days in {name}</h2>
            {[a, b, food].map((x, i) => (
              <div className="day" key={i}>
                <b>Day 0{i + 1}</b> {i === 2 ? "Taste · " : ""}
                {x}
              </div>
            ))}
            <Gallery
              frames={[
                [landscapes[name], c.img, "Arrival"],
                [second, pic, "Explore"],
                [null, 17, "Stay"],
              ]}
              title={name}
            />
            <small>
              Illustrative footage, weather on cards and sample itinerary.
              Properties and prices are simulated.
            </small>
          </div>
          <div className="box stack">
            <h3>
              <MapPin size={18} className="inline" /> {name}
            </h3>
            <Local c={c} />
            <button
              className="primary"
              onClick={() =>
                search(fresh(0, name, name === "Delhi" ? "Mumbai" : "Delhi"))
              }
            >
              Search flights
            </button>
            <button className="blue" onClick={() => search(fresh(7, name))}>
              Browse activities →
            </button>
          </div>
        </section>
        <h2>Recommended stays</h2>
        <section className="tiles">
          {db.Hotels.slice(0, 3).map((_, i) => (
            <Card key={i} p={product(fresh(1, name), i, db)} />
          ))}
        </section>
        <button className="next-stop" onClick={() => nav("/explore/" + near)}>
          <Film photo={city(near).img} id={landscapes[near]} />
          <h2>Next stop · {near} →</h2>
        </button>
      </div>
    </main>
  );
}
