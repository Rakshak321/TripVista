import SearchLoader from "./src/components/animations/SearchLoader";
import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Plane } from "lucide-react";
import toast from "react-hot-toast";
import { Swiper, SwiperSlide } from "swiper/react";
import { api } from "./api";
import {
  cats,
  date,
  plus,
  fmt,
  useApp,
  img,
  count,
  stay,
  round,
  nights,
  product,
  trip,
} from "./model.jsx";
import { Select, Counter, Save } from "./Controls.jsx";
import { DetailScene } from "./src/cinematic/environments/Explore";
import Film from "./src/cinematic/environments/Film";
import { films, previewOf } from "./src/config/cinematicScenes";
import { useMotionState } from "./src/hooks/useHeroAnimation";
import { Play, Pause } from "lucide-react";
function Card({ p, list = false }) {
  const [preview, show] = useState(false),
    video = previewOf(p),
    { lite, off } = useMotionState();
  let { money, go, city, add } = useApp(),
    { i, k } = p,
    view = () => go("details/" + i, p);
  return (
    <article className={"card " + (list ? "listing" : "")}>
      <div
        className="relative min-w-0"
        onMouseEnter={() => show(true)}
        onMouseLeave={() => show(false)}
      >
        {k !== 0 && (
          <Swiper>
            {[p.pic, stay(p) ? 12 : city(p.to).img, 17].map((n, j) => (
              <SwiperSlide key={j}>
                <img
                  className="banner"
                  loading="lazy"
                  alt=""
                  src={img(n, 640)}
                />
              </SwiperSlide>
            ))}
          </Swiper>
        )}
        {video && !off && !lite && !window.tripPhotos && (
          <>
            {preview && <Film className="rollover" id={video} photo={p.pic} />}
            <button
              className="preview-tap"
              aria-label="Preview"
              aria-pressed={preview}
              onClick={() => show(!preview)}
            >
              {preview ? <Pause /> : <Play />}
            </button>
          </>
        )}
        <Save p={p} />
      </div>
      <div className="grow">
        <h3>
          {k === 0 && <Plane className="blue inline" />} {p.name}
        </h3>
        {k === 0 ? (
          <>
            <small>
              TV {401 + i} · {p.fare} · {p.Class}
            </small>
            <h3>
              {p.dep} {city(p.from).code} → {p.arr} {city(p.to).code}
            </h3>
            {p.duration} · {p.stop} · 15 kg
          </>
        ) : (
          <>
            <b className="green">★ {p.rate.toFixed(1)}</b> · {p.type} ·{" "}
            {p.duration}
            {stay(p) ? (
              <p>
                {p.stars} stars · {p.area} · {i + 1} km
                <br />
                {p.amenities.join(" · ")}
              </p>
            ) : k === 3 ? (
              <p>
                {i + 4} days · {p.stars}★ hotel · Breakfast · Transfers ·
                Sightseeing
              </p>
            ) : k === 4 ? (
              <p>
                {24 - i * 6} seats · {p.Quota || "General"}
              </p>
            ) : k === 6 ? (
              <p>
                {i === 2 ? 6 : 4} seats · {p.time || "10:00"}
              </p>
            ) : null}
          </>
        )}
        {list && (
          <details>
            <summary>View details</summary>
            {money(p.price)} × {p.qty} + 5% tax ·{" "}
            {p.refundable ? "Refundable before travel" : "Non-refundable"}
            {k === 0 && " · Cabin bag 7 kg"}
          </details>
        )}
      </div>
      <div>
        <s>{money(p.price * 1.2)}</s>
        <h3>{money(p.price)}</h3>
        <small>
          {stay(p) ? "per night" : "base fare"} + {money(0.05 * p.price)} tax
        </small>
        <button className="primary" onClick={view}>
          {stay(p) ? "View Rooms" : k === 0 ? "Select flight" : "View Details"}
        </button>
        {!list && k === 3 && (
          <div className="line blue">
            <button onClick={() => add(p)}>Add to Cart</button>
            <button onClick={() => add(p, true)}>Book Now</button>
          </div>
        )}
      </div>
    </article>
  );
}

function Results() {
  const { off } = useMotionState();
  let { q, db, nav, go, money } = useApp(),
    { k } = q,
    [filters, F] = useState({}),
    [sort, S] = useState("Recommended"),
    [max, B] = useState(0),
    items = db[cats[k]].map((_, i) => product(q, i, db)),
    limit = Math.max(1, ...items.map((p) => p.price)),
    props =
      k === 0
        ? {
            Airline: "name",
            Stops: "stop",
            Departure: "dep",
            Arrival: "arr",
            Duration: "duration",
          }
        : stay(q)
          ? {
              Stars: "stars",
              Rating: "rate",
              Location: "area",
              Property: "type",
            }
          : k === 3
            ? { Duration: "duration", Theme: "type", Stars: "stars" }
            : { Type: "type" },
    checks = stay(q)
      ? [
          "Free cancellation",
          "Breakfast included",
          "Swimming pool",
          "Wi-Fi",
          "Parking",
          "Air conditioning",
        ]
      : k === 0
        ? ["Refundable"]
        : k === 3
          ? ["Breakfast", "Transfers", "International", "Domestic"]
          : [];
  let results = items.filter(
    (p) =>
      (!q.property || p.name.startsWith(q.property)) &&
      p.price <= (max || limit) &&
      ["Budget", "Price per night"].every(
        (f) => !Number(q[f]) || p.price <= Number(q[f]),
      ) &&
      ["Bus", "Cab", "Activity", "Property type", "Duration"].every(
        (f) => !q[f] || q[f] === "Any" || [p.type, p.duration].includes(q[f]),
      ) &&
      Object.entries(filters).every(
        ([f, v]) =>
          !v ||
          v === "Any" ||
          (props[f]
            ? String(p[props[f]]) === v
            : f === "Refundable"
              ? p.refundable
              : k === 3
                ? ["Breakfast", "Transfers"].includes(f) ||
                  ([
                    "Bali",
                    "Dubai",
                    "Maldives",
                    "Thailand",
                    "Singapore",
                    "Paris",
                    "Switzerland",
                    "Japan",
                  ].includes(q.to)
                    ? "International"
                    : "Domestic") === f
                : p.amenities.includes(f)),
      ),
  );
  if (sort !== "Recommended")
    results.sort((a, b) =>
      sort === "Fastest"
        ? a.mins - b.mins
        : (sort === "Highest price" ? -1 : 1) * (a.price - b.price),
    );
  return (
    <main className="wrap body results-page">
      <SearchLoader k={k} />
      {!off && <div className={"arrival arrive-" + k} aria-hidden="true" />}
      <section className={"box result-head route-" + k}>
        <Film
          priority
          id={k === 4 ? 48925 : k === 0 ? 4204 : films[k]}
          photo={[4, 5, 19, 24, 1, 20, 21, 23][k]}
        />
        <div className="line">
          <h2>
            {cats[k]} · {!stay(q) && k !== 7 && q.from + " → "}
            {q.to}
          </h2>
          <button
            className="primary"
            onClick={() => nav("/", { state: { q } })}
          >
            Modify search
          </button>
        </div>
        {trip(q)}
        {k === 0 && (
          <div className="strip">
            {Array.from({ length: 7 }, (_, i) => plus(i, q.start)).map(
              (start) => (
                <button
                  key={start}
                  className={start === q.start ? "selected" : ""}
                  onClick={() =>
                    go("results", { ...q, start, end: plus(nights(q), start) })
                  }
                >
                  {fmt(start)}
                  <b>{money(product({ ...q, start }, 0, db).price)}</b>
                </button>
              ),
            )}
          </div>
        )}
      </section>
      <div className="split">
        <aside className="box stack">
          <div className="line">
            <h3>Filters</h3>
            <button
              className="blue"
              onClick={() => {
                F({});
                B(0);
              }}
            >
              Reset
            </button>
          </div>
          <label>
            Up to {money(max || limit)}
            <input
              type="range"
              min="1"
              max={limit}
              value={max || limit}
              onChange={(e) => B(+e.target.value)}
            />
          </label>
          {k === 3 && (
            <Select
              title="Destination"
              value={q.to}
              options={db.Destinations.map((x) => x.name)}
              set={(to) => go("results", { ...q, to })}
            />
          )}
          {Object.entries(props).map(([f, v]) => (
            <Select
              key={f}
              title={f}
              value={filters[f]}
              options={["Any", ...new Set(items.map((p) => p[v]))]}
              set={(x) => F({ ...filters, [f]: x })}
            />
          ))}
          {checks.map((f) => (
            <label key={f}>
              <input
                type="checkbox"
                checked={!!filters[f]}
                onChange={() => F({ ...filters, [f]: !filters[f] })}
              />{" "}
              {f}
            </label>
          ))}
        </aside>
        <div>
          <div className="line">
            <b>{results.length} options</b>
            <Select
              title="Sort by"
              value={sort}
              set={S}
              options={[
                "Recommended",
                "Cheapest",
                "Highest price",
                ...(k === 0 ? ["Fastest"] : []),
              ]}
            />
          </div>
          {results.map((p) => (
            <Card list key={p.id} p={p} />
          ))}
          {!results.length && (
            <h3>No matches. Try adjusting your filters or search.</h3>
          )}
        </div>
      </div>
    </main>
  );
}
const MapView = React.lazy(() => import("./Map.jsx"));
function Local({ c }) {
  let [w, W] = useState("Loading weather…");
  useEffect(() => {
    api
      .get("https://api.open-meteo.com/v1/forecast", {
        params: {
          latitude: c.lat,
          longitude: c.lng,
          current: "temperature_2m",
        },
      })
      .then((r) => W(r.data.current.temperature_2m + " °C · Open-Meteo"))
      .catch(() => W("Weather unavailable"));
  }, [c.name]);
  return (
    <>
      <p>
        {c.name} · {w}
      </p>
      <React.Suspense fallback="Loading map…">
        <MapView c={c} />
      </React.Suspense>
    </>
  );
}
function Detail() {
  let { q, db, city, money, add, C, cart, go } = useApp(),
    [r, R] = useState(q),
    [deck, setDeck] = useState(0),
    i = +useParams().index,
    p = product(r, i, db),
    { k, to } = p,
    change = (f, v) => R({ ...r, [f]: v }),
    book = (buy) => {
      if (k === 6 && count(p) > (i === 2 ? 6 : 4))
        return toast.error("Choose a cab with enough seats");
      if (
        !p.start ||
        p.start < plus(0) ||
        (round(p) && (!p.end || p.end < plus(stay(p) ? 1 : 0, p.start))) ||
        (k === 5 && p.seats.length !== count(p)) ||
        p.Infants > p.Adults
      )
        return toast.error("Check travel dates and passenger or seat counts");
      add({ ...p, edit: undefined }, buy, q.edit);
    };
  return (
    <main className="wrap body right">
      <section className="box stack">
        <h2>
          {p.name} · {to}
        </h2>
        <DetailScene p={p} />
        <h3>
          {p.type || p.Class} · {p.duration} · ★ {p.rate}
        </h3>
        {k === 0 && (
          <p>
            {p.from} {p.dep} → {to} {p.arr} · {p.stop} · 15 kg checked + 7 kg
            cabin
          </p>
        )}
        {stay(p) && (
          <>
            <p>
              {p.stars} star property near {to} {p.area}.{" "}
              {p.amenities.join(" · ")}. Check in 14:00, check out 11:00. Photo
              ID required.
            </p>
            <h3>Available rooms</h3>
            <Select
              title="Room"
              options={["Standard", "Suite"]}
              value={p.room}
              set={(v) => change("room", v)}
            />
            Suite upgrade + {money(1500)} per night.
          </>
        )}
        {k === 3 && (
          <>
            <p>
              Explore {to} with a {p.stars}★ stay, daily breakfast, sightseeing
              and scheduled transfers. Airfare, tickets and personal expenses
              excluded.
            </p>
            {Array.from({ length: i + 4 }, (_, j) => (
              <details key={j}>
                <summary>Day {j + 1}</summary>
                {j === 0
                  ? "Transfer and hotel check-in"
                  : j === i + 3
                    ? "Breakfast and departure"
                    : [
                        "Guided walking tour",
                        "Market visit and local cuisine",
                        "Scenic drive and sunset stop",
                        "Free day for shopping",
                        "Regional cultural tour",
                      ][j - 1]}
              </details>
            ))}
            <details>
              <summary>Can I extend my trip?</summary>Book additional nights
              separately.
            </details>
          </>
        )}
        {k === 5 && (
          <>
            <h3>Select {count(p)} seats</h3>
            <div className="tabs">
              {["Lower deck", "Upper deck"].map((s, i) => (
                <button
                  key={s}
                  className={deck === i ? "active" : ""}
                  onClick={() => setDeck(i)}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="cabin" key={deck}>
              <span>Front · {deck ? "Upper" : "Lower"}</span>
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 16 }, (_, j) => deck * 16 + j + 1).map(
                  (n) => (
                    <button
                      key={n}
                      aria-pressed={p.seats.includes(n)}
                      disabled={
                        n % 7 === 0 ||
                        (!p.seats.includes(n) && p.seats.length >= count(p))
                      }
                      className={p.seats.includes(n) ? "primary" : "tile"}
                      onClick={() =>
                        change(
                          "seats",
                          p.seats.includes(n)
                            ? p.seats.filter((x) => x !== n)
                            : [...p.seats, n],
                        )
                      }
                    >
                      {n}
                    </button>
                  ),
                )}
              </div>
            </div>
            <b key={p.seats.length} className="ticker">
              {p.seats.length} selected · {money(p.price * p.seats.length)}{" "}
              before tax
            </b>
            {["board", "drop"].map((f) => (
              <Select
                key={f}
                title={f}
                options={["Central station", "Market", "Bypass"]}
                value={p[f]}
                set={(v) => change(f, v)}
              />
            ))}
          </>
        )}
        {(stay(p) || k === 3) && (
          <>
            <h3>Explore nearby</h3>
            <p>
              {{
                Goa: "Fontainhas · Miramar Beach",
                Manali: "Hadimba Temple · Old Manali",
                Kashmir: "Dal Lake · Shalimar Bagh",
                Jaipur: "Hawa Mahal · City Palace",
                Mumbai: "Marine Drive · Gateway of India",
                Delhi: "India Gate · Lodhi Garden",
                Paris: "Eiffel Tower · Musée d’Orsay",
                Dubai: "Dubai Creek · Burj Khalifa",
              }[to] || "Explore the city centre on the map."}
            </p>
            <Local c={city(to)} />
            <h3>Guest reviews · demo</h3>
            {db.Reviews.slice(0, 2).map((r) => (
              <p key={r.name}>
                {r.name} · {r.text}
              </p>
            ))}
            <h3>Similar options</h3>
            {db[cats[k]].map(
              (x, j) =>
                j !== i && (
                  <button
                    key={j}
                    className="blue"
                    onClick={() => go("details/" + j, q)}
                  >
                    {x.name}
                  </button>
                ),
            )}
          </>
        )}
        <p>
          {stay(p)
            ? p.amenities.includes("Free cancellation")
              ? "Free cancellation before check-in."
              : "Non-refundable stay."
            : p.refundable
              ? "Cancel before departure for a demo refund."
              : "Non-refundable fare."}
        </p>
      </section>
      <aside className="box stack sticky">
        <h3>Booking summary</h3>
        {trip(p)}
        {(round(p) ? ["start", "end"] : ["start"]).map((f) => (
          <label key={f}>
            {f === "start" ? "Travel date" : "End date"}
            <input
              type="date"
              min={plus(0)}
              value={p[f]}
              onChange={(e) => change(f, e.target.value)}
            />
          </label>
        ))}
        <Counter
          q={p}
          change={change}
          fields={[
            "Adults",
            "Children",
            ...(stay(p) || k === 3 ? ["Rooms"] : []),
          ]}
        />
        <p>
          Base {money(p.total)} · Tax {money(p.total * 0.05)}
          <br />
          Savings {money(p.price * 0.2 * p.qty)}
        </p>
        <h2>{money(p.total * 1.05)}</h2>
        <button className="tile blue" onClick={() => book(false)}>
          {q.edit ? "Update cart" : "Add to Cart"}
        </button>
        <button className="primary" onClick={() => book(true)}>
          Book Now
        </button>
      </aside>
    </main>
  );
}

export { Card, Results, Detail, Local };
