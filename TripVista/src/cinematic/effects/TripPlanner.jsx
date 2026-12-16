import React, { useState, useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Check,
  Compass,
  GripVertical,
  Plane,
  Plus,
  X,
  ChevronRight,
} from "lucide-react";
import { useApp, product, fresh, fmt, plus, img } from "../../../model";
import { guide } from "../../config/destinations";
import { useMotionState } from "../../hooks/useHeroAnimation";
import WorldRoute from "./WorldRoute";
import "./planner.css";

const ideas = {
  Coast: ["Goa", "Maldives", "Kerala", "Andaman", "Bali"],
  Mountains: ["Manali", "Ladakh", "Kashmir", "Switzerland", "Shimla"],
  Culture: ["Rajasthan", "Jaipur", "Delhi", "Paris", "Japan"],
  Cities: ["Dubai", "Mumbai", "Paris", "Singapore", "Delhi"],
};
export function PlanButton({ mobile = false }) {
  const { M, loc, itinerary } = useApp();
  const { introVisible } = useMotionState();
  if (
    !mobile &&
    (introVisible ||
      (!["/", "/wishlist", "/account", "/account/Overview"].includes(
        loc.pathname,
      ) &&
        !loc.pathname.startsWith("/explore/")))
  )
    return null;
  return (
    <button
      aria-label="Trip planner"
      title="Trip planner"
      className={mobile ? "plan-dock" : "plan-button"}
      onClick={() => M(<TripPlanner />)}
    >
      <Compass size={25} />
      <span>{mobile ? "Plan" : "Trip planner"}</span>
      {itinerary.stops.length > 0 && <b>{itinerary.stops.length}</b>}
    </button>
  );
}
export function AddStop({ name, compact = false }) {
  const { M, itinerary: p, setItinerary } = useApp();
  const saved = p.stops.some((s) => s.name === name);
  const label = saved ? "View trip plan" : "Add to trip";
  function add() {
    if (!saved)
      setItinerary((cur) => ({
        ...cur,
        stops: [...cur.stops, { name, nights: 2 }],
      }));
    M(<TripPlanner view="route" />);
  }
  return (
    <button
      className={compact ? "pin-stop" : "add-stop"}
      onClick={add}
      title={label}
      aria-label={label + " · " + name}
    >
      {saved ? <Check size={18} /> : <Plus size={18} />}
      {!compact && label}
    </button>
  );
}
function TripPlanner({ view }) {
  const { db, city, search, money, itinerary: p, setItinerary, nav } = useApp();
  const { origin, date, stops } = p;
  const [tab, setTab] = useState(view || (stops.length ? "route" : "ideas"));
  const [interest, pick] = useState("Coast");
  const [choice, select] = useState("");
  const [drag, setDrag] = useState(null);
  const held = useRef(null);
  const edit = (fields) => setItinerary((prev) => ({ ...prev, ...fields }));
  const used = (n) => stops.some((x) => x.name === n);
  const cities = db.Destinations.map((c) => c.name);
  const available = cities.filter((n) => !used(n));
  function add(name) {
    if (!name || used(name)) return;
    edit({ stops: [...stops, { name, nights: 2 }] });
    select("");
  }
  const route = [origin, ...stops.map((s) => s.name)];
  const nights = stops.reduce((sum, x) => sum + x.nights, 0);
  const depart = date || plus(7);
  const legs = stops.map(({ name }, i) => ({
    from: route[i],
    to: name,
    start: plus(
      stops.slice(0, i).reduce((sum, x) => sum + x.nights, 0),
      depart,
    ),
  }));
  const flights = legs.filter((l) => l.from !== l.to);
  const invalidDate = !date || date < plus(0);
  function find() {
    const [first, ...others] = flights;
    search({
      ...fresh(0, first.to, first.from),
      start: first.start,
      end: plus(3, first.start),
      mode: others.length ? "Multi City" : "One Way",
      legs: others,
    });
  }
  function reorder(index, target) {
    if (index === target || target < 0 || target >= stops.length) return;
    const next = [...stops];
    next.splice(target, 0, next.splice(index, 1)[0]);
    edit({ stops: next });
  }
  function move(e) {
    if (!held.current) return;
    const index = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("[data-stop]")?.dataset.stop;
    if (index !== undefined && Number(index) !== held.current.target) {
      held.current.target = Number(index);
      setDrag({ ...held.current });
    }
  }
  function release(e) {
    if (held.current && e.type === "pointerup")
      reorder(held.current.index, held.current.target);
    held.current = null;
    setDrag(null);
  }
  const recommended = ideas[interest]
    .filter((n) => cities.includes(n) && n !== origin)
    .slice(0, 3);
  return (
    <div className="planner">
      <div className="planner-top">
        <div>
          <Compass size={25} />
          <h2>Trip planner</h2>
        </div>
        <div className="plan-tabs">
          <button
            aria-pressed={tab === "ideas"}
            onClick={() => setTab("ideas")}
          >
            Find ideas
          </button>
          <button
            aria-pressed={tab === "route"}
            onClick={() => setTab("route")}
          >
            My route <b>{stops.length}</b>
          </button>
        </div>
      </div>
      {tab === "ideas" ? (
        <div className="plan-content">
          <h3>Where would you like to go?</h3>
          <div className="idea-types">
            {Object.keys(ideas).map((k) => (
              <button
                key={k}
                aria-pressed={interest === k}
                onClick={() => pick(k)}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="idea-list" key={interest}>
            {recommended.map((name) => {
              const c = city(name),
                data = guide(c),
                price = product(fresh(3, name, origin), 0, db).price;
              return (
                <article key={name}>
                  <button
                    className="idea-info"
                    onClick={() => nav("/explore/" + encodeURIComponent(name))}
                  >
                    <img src={img(c.img, 640)} alt="" />
                    <span>
                      <b>
                        {name} <ChevronRight size={14} />
                      </b>
                      <small>
                        {data[1]} · {data[2]}
                      </small>
                      <small>Packages from {money(price)}</small>
                    </span>
                  </button>
                  <button
                    className="idea-add"
                    disabled={used(name)}
                    onClick={() => add(name)}
                    aria-label={"Add " + name}
                  >
                    {used(name) ? <Check /> : <Plus />}
                  </button>
                </article>
              );
            })}
          </div>
          <button className="primary" onClick={() => setTab("route")}>
            {stops.length ? "View my route" : "Build a route"}{" "}
            <ArrowRight size={16} />
          </button>
        </div>
      ) : (
        <div className="plan-content">
          <div className="origin-row">
            <label>
              Leaving from
              <select
                value={origin}
                onChange={(e) => edit({ origin: e.target.value })}
              >
                {cities.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              Start date
              <input
                type="date"
                aria-invalid={invalidDate}
                min={plus(0)}
                value={date}
                onChange={(e) => edit({ date: e.target.value })}
              />
            </label>
          </div>
          {invalidDate && (
            <small role="alert">Choose today or a future date to search.</small>
          )}
          {stops.length > 0 && <WorldRoute names={route} />}
          <div className="add-place">
            <select
              aria-label="Choose another stop"
              value={choice}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">Next stop</option>
              {available.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            <button disabled={!choice} onClick={() => add(choice)}>
              <Plus size={16} /> Add stop
            </button>
          </div>
          {!stops.length ? (
            <p>
              Choose your first stop above or explore destinations in Find
              ideas.
            </p>
          ) : (
            <>
              <small>Drag the grip or use the arrows to reorder stops.</small>
              <div className="plan-stops">
                {stops.map(({ name, nights }, i) => (
                  <div
                    data-stop={i}
                    className={
                      "plan-stop" +
                      (drag?.index === i ? " grabbed" : "") +
                      (drag?.target === i ? " receiving" : "")
                    }
                    key={name}
                  >
                    <span
                      className="grip"
                      aria-hidden="true"
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        held.current = { index: i, target: i };
                        setDrag(held.current);
                      }}
                      onPointerMove={move}
                      onPointerUp={release}
                      onPointerCancel={release}
                    >
                      <GripVertical size={19} />
                    </span>
                    <button
                      className="stop-name"
                      onClick={() =>
                        nav("/explore/" + encodeURIComponent(name))
                      }
                    >
                      {name}
                      <small>{fmt(legs[i].start)}</small>
                    </button>
                    <select
                      aria-label={"Nights in " + name}
                      value={nights}
                      onChange={(e) =>
                        edit({
                          stops: stops.map((s) =>
                            s.name === name
                              ? { ...s, nights: +e.target.value }
                              : s,
                          ),
                        })
                      }
                    >
                      {Array.from({ length: 14 }, (_, j) => (
                        <option key={j} value={j + 1}>
                          {j + 1} night{j === 0 ? "" : "s"}
                        </option>
                      ))}
                    </select>
                    <button
                      aria-label={"Move " + name + " up"}
                      disabled={!i}
                      onClick={() => reorder(i, i - 1)}
                    >
                      <ArrowUp />
                    </button>
                    <button
                      aria-label={"Move " + name + " down"}
                      disabled={i === stops.length - 1}
                      onClick={() => reorder(i, i + 1)}
                    >
                      <ArrowDown />
                    </button>
                    <button
                      aria-label={"Remove " + name}
                      onClick={() =>
                        edit({ stops: stops.filter((s) => s.name !== name) })
                      }
                    >
                      <X />
                    </button>
                  </div>
                ))}
              </div>
              <b aria-live="polite">
                {nights} {nights === 1 ? "night" : "nights"} · Ends{" "}
                {fmt(plus(nights, depart))}
              </b>
              <button
                disabled={invalidDate}
                className="primary"
                onClick={
                  flights.length
                    ? find
                    : () =>
                        search({
                          ...fresh(1, origin),
                          start: date,
                          end: plus(nights, date),
                        })
                }
              >
                {flights.length ? (
                  <>
                    <Plane size={18} /> Search{" "}
                    {flights.length > 1 ? "multi-city " : ""}flights
                  </>
                ) : (
                  "Find stays"
                )}
              </button>
            </>
          )}
        </div>
      )}
      <div className="plan-note">Saved in this browser · Simulated trips</div>
    </div>
  );
}
