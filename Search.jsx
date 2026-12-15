import React, { useState, useEffect, useRef } from "react";
import { ArrowLeftRight, ChevronDown, Search } from "lucide-react";
import toast from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion";
import BookingPanel from "./src/components/hero/BookingPanel";
import { useMotionState } from "./src/hooks/useHeroAnimation";
import { timing } from "./src/data/heroConfig";
import gsap from "gsap";
import DatePicker from "react-datepicker";
import { api } from "./api";
import {
  cats,
  icons,
  date,
  iso,
  plus,
  fmt,
  fresh,
  useApp,
  count,
  stay,
  round,
  rates,
  extras,
} from "./model.jsx";
import {
  MapPinned,
  PlaneTakeoff,
  PlaneLanding,
  CalendarDays,
  UsersRound,
  MapPin,
} from "lucide-react";
import Stage from "./src/cinematic/camera/Stage";
import RouteMap from "./src/cinematic/effects/RouteMap";
import { Select, Counter } from "./Controls.jsx";
import PlaceSuggestions from "./src/cinematic/effects/PlaceSuggestions";
function Engine({ q, Q, onCategory }) {
  const { off } = useMotionState();
  const [turn, rotate] = useState(0);
  function swap() {
    P("");
    const left = ref.current.querySelector(".from strong"),
      right = ref.current.querySelector(".to strong");
    if (!off) {
      const distance =
        right.getBoundingClientRect().left - left.getBoundingClientRect().left;
      for (const [el, dx] of [
        [left, distance],
        [right, -distance],
      ]) {
        el.animate(
          [
            { transform: "translateX(" + dx + "px)", opacity: 0.45 },
            { transform: "translateX(0)", opacity: 1 },
          ],
          { duration: 320, easing: "ease-out" },
        );
        el.parentNode.animate(
          [{ background: "#d9efff" }, { background: "transparent" }],
          { duration: 400 },
        );
      }
    }
    rotate((n) => n + 180);
    Q({ ...q, to: q.from, from: q.to });
  }

  let { db, city, search, lang, M } = useApp(),
    [pop, P] = useState(""),
    [term, T] = useState(""),
    ref = useRef(),
    { k, mode } = q,
    flight = k === 0,
    hotel = stay(q),
    change = (f, v) => Q((o) => ({ ...o, [f]: v })),
    pair = !hotel && k !== 7;
  useEffect(() => {
    let f = (e) => {
      if (!ref.current?.contains(e.target) || e.key === "Escape") P("");
    };
    document.addEventListener("pointerdown", f);
    document.addEventListener("keydown", f);
    return () => {
      document.removeEventListener("pointerdown", f);
      document.removeEventListener("keydown", f);
    };
  }, []);
  function field(id, title, main, small, content) {
    return (
      <div className={"field " + id}>
        <button
          onClick={() => {
            T("");
            P(pop === id ? "" : id);
            if (id === "end" && !round(q)) change("mode", "Round Trip");
          }}
        >
          <span>
            {React.createElement(
              {
                from: flight ? PlaneTakeoff : MapPin,
                to: flight ? PlaneLanding : MapPin,
                start: CalendarDays,
                end: CalendarDays,
                people: UsersRound,
              }[id],
              { size: 16 },
            )}
            {title} <ChevronDown size={13} />
          </span>
          <strong>{main}</strong>
          <small>{small}</small>
        </button>
        <AnimatePresence>
          {pop === id && (
            <motion.div
              key={id}
              className="pop"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4, pointerEvents: "none" }}
              transition={{ duration: off ? 0 : timing.menu }}
            >
              {content}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
  function place(id, title) {
    let c = city(q[id]);
    return field(
      id,
      title,
      c.name,
      flight
        ? c.code +
            ", " +
            ({
              DEL: "Indira Gandhi International Airport",
              BOM: "Chhatrapati Shivaji Maharaj International Airport",
            }[c.code] || c.name + " Airport")
        : k === 4
          ? "Railway station"
          : q.property || "City or area",
      <>
        <input
          autoFocus
          placeholder={
            hotel ? "Search city or property" : "Search city or code"
          }
          value={term}
          onChange={(e) => T(e.target.value)}
        />
        {hotel &&
          term &&
          db[cats[k]]
            .filter((x) => x.name.toLowerCase().includes(term.toLowerCase()))
            .map((x) => (
              <button
                key={x.name}
                className="line"
                onClick={() => {
                  change("property", x.name);
                  P("");
                }}
              >
                {x.name} · {q.to}
              </button>
            ))}
        <PlaceSuggestions
          cities={db.Destinations}
          value={c.name}
          term={term}
          onSelect={(name) => {
            change(id, name);
            change("property", "");
            P("");
          }}
        />
      </>,
    );
  }
  function calendar(id, title) {
    let v = q[id],
      hide = id === "end" && !round(q);
    return field(
      id,
      title,
      hide ? (
        <em>Add return</em>
      ) : (
        <>
          {fmt(v).slice(0, -2)}
          <sub>’{fmt(v).slice(-2)}</sub>
        </>
      ),
      hide
        ? "Save more on round trips"
        : date(v).toLocaleString("en", { weekday: "long" }),
      <DatePicker
        inline
        selected={date(v)}
        minDate={date(id === "start" ? plus(0) : plus(hotel ? 1 : 0, q.start))}
        onChange={(d) => {
          let value = iso(d);
          Q({
            ...q,
            [id]: value,
            ...(id === "start" && value >= q.end
              ? { end: plus(2, value) }
              : {}),
          });
          P("");
        }}
      />,
    );
  }
  return (
    <BookingPanel
      ref={ref}
      k={k}
      select={(i) => {
        P("");
        rotate(0);
        onCategory?.(i);
        Q(fresh(i));
      }}
    >
      {k >= 8 ? (
        <Tools visa={k === 8} />
      ) : (
        <>
          <div className="modes">
            {flight || k === 6 ? (
              (flight
                ? ["One Way", "Round Trip", "Multi City"]
                : ["One Way", "Round Trip"]
              ).map((m) => (
                <button
                  className={m === mode ? "chosen" : ""}
                  key={m}
                  onClick={() => change("mode", m)}
                >
                  <i />
                  {m}
                </button>
              ))
            ) : (
              <b>Find {cats[k].toLowerCase()}</b>
            )}
            {(flight || k === 6) && (
              <button
                className="route-button"
                onClick={() => M(<RouteMap q={q} />)}
              >
                <MapPinned size={16} /> View route
              </button>
            )}
          </div>
          <div className="fields">
            {pair && (
              <div className="relative flex-1">
                {place(
                  "from",
                  k === 6 ? "Pickup" : k === 4 ? "From station" : "From",
                )}
                <button
                  className="swap circle"
                  aria-label="Swap"
                  onClick={swap}
                >
                  <motion.div
                    animate={{ rotate: turn }}
                    transition={{ duration: off ? 0 : 0.3 }}
                  >
                    <ArrowLeftRight size={19} />
                  </motion.div>
                </button>
              </div>
            )}
            {place(
              "to",
              hotel || k === 7 || k === 3
                ? "Destination"
                : k === 6
                  ? "Drop"
                  : k === 4
                    ? "To station"
                    : "To",
            )}
            {calendar("start", hotel ? "Check-in" : "Departure")}
            {(hotel || ((flight || k === 6) && mode !== "Multi City")) &&
              calendar("end", hotel ? "Check-out" : "Return")}
            {field(
              "people",
              flight
                ? "Travellers & Class"
                : hotel
                  ? "Guests & Rooms"
                  : "Travellers",
              <>
                {count(q)}{" "}
                <sub>
                  {hotel ? "Guest" : "Traveller"}
                  {count(q) > 1 ? "s" : ""}
                </sub>
              </>,
              flight
                ? q.Class
                : hotel
                  ? q.Rooms + " room(s)"
                  : q.Adults + " adults",
              <>
                <Counter
                  q={q}
                  change={change}
                  fields={[
                    "Adults",
                    "Children",
                    ...(flight
                      ? ["Infants"]
                      : hotel
                        ? ["Rooms", ...(k === 2 ? ["Bedrooms"] : [])]
                        : []),
                  ]}
                />
                {flight && (
                  <Select
                    title="Class"
                    value={q.Class}
                    options={[
                      "Economy",
                      "Premium Economy",
                      "Business",
                      "First Class",
                    ]}
                    set={(v) => change("Class", v)}
                  />
                )}
                <button className="primary" onClick={() => P("")}>
                  Done
                </button>
              </>,
            )}
          </div>
          {mode === "Multi City" && (
            <div>
              {q.legs.map((l, i) => (
                <div className="flex gap-2 flex-wrap" key={i}>
                  {["from", "to", "start"].map((f) => {
                    let set = (v) =>
                      change(
                        "legs",
                        q.legs.map((x, j) => (j === i ? { ...x, [f]: v } : x)),
                      );
                    return f === "start" ? (
                      <input
                        key={f}
                        type="date"
                        value={l.start}
                        onChange={(e) => set(e.target.value)}
                      />
                    ) : (
                      <Select
                        key={f}
                        title={f}
                        value={l[f]}
                        options={db.Destinations.map((x) => x.name)}
                        set={set}
                      />
                    );
                  })}
                  <button
                    onClick={() =>
                      change(
                        "legs",
                        q.legs.filter((x) => x !== l),
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                onClick={() =>
                  change("legs", [
                    ...q.legs,
                    {
                      from: q.legs.at(-1)?.to || q.to,
                      to: "Goa",
                      start: plus(1, q.legs.at(-1)?.start || q.start),
                    },
                  ])
                }
              >
                + Add flight
              </button>
            </div>
          )}
          <div className="fares">
            {flight ? (
              <>
                <b>Special Fares</b>
                {["Regular", "Student", "Senior Citizen"].map((f) => (
                  <button
                    key={f}
                    className={q.fare === f ? "selected" : ""}
                    onClick={() => change("fare", f)}
                  >
                    {f}
                  </button>
                ))}
              </>
            ) : (
              Object.entries(extras[k]).map(([f, a]) => (
                <Select
                  key={f}
                  title={f}
                  value={q[f]}
                  options={a}
                  set={(v) => change(f, v)}
                />
              ))
            )}
            {k === 6 && (
              <label>
                Pickup time
                <input
                  type="time"
                  value={q.time || "10:00"}
                  onChange={(e) => change("time", e.target.value)}
                />
              </label>
            )}
          </div>
          <button
            className="primary search"
            onPointerDown={(e) => {
              if (off) return;
              const node = e.currentTarget,
                rect = node.getBoundingClientRect();
              const ring = node.querySelector("i");
              ring.style.left = e.clientX - rect.left + "px";
              ring.style.top = e.clientY - rect.top + "px";
              ring.animate(
                [
                  { opacity: 0.6, transform: "scale(0)" },
                  { opacity: 0, transform: "scale(24)" },
                ],
                { duration: 410, fill: "forwards" },
              );
            }}
            onClick={() =>
              (pair && q.to === q.from) ||
              q.start < plus(0) ||
              (round(q) && q.end < q.start) ||
              q.Infants > q.Adults ||
              (mode === "Multi City" &&
                (!q.legs.length ||
                  q.legs.some(
                    (x, i) =>
                      x.from === x.to ||
                      !x.start ||
                      x.start < (q.legs[i - 1]?.start || q.start),
                  )))
                ? toast.error("Check locations, dates and passenger counts")
                : search(q)
            }
          >
            <i aria-hidden="true" />
            <Search size={22} />
            {lang === "English"
              ? "Search " +
                [
                  "flights",
                  "hotels",
                  "villas",
                  "holidays",
                  "trains",
                  "buses",
                  "cabs",
                  "activities",
                ][k]
              : "खोजें"}
          </button>
        </>
      )}
    </BookingPanel>
  );
}

function Amount({ value }) {
  const { off } = useMotionState();
  const target = useRef(),
    counter = useRef({ n: 0 });
  React.useLayoutEffect(() => {
    const node = target.current;
    if (off) {
      counter.current.n = value;
      node.textContent = value.toFixed(2);
      return;
    }
    const tween = gsap.to(counter.current, {
      n: value,
      duration: 0.38,
      ease: "power2.out",
      onUpdate: () => (node.textContent = counter.current.n.toFixed(2)),
    });
    return () => tween.kill();
  }, [value, off]);
  return <span ref={target} />;
}
function Tools({ visa }) {
  const [angle, spin] = useState(0);
  const { off } = useMotionState();

  let { fx, updated } = useApp(),
    [a, A] = useState("USD"),
    [b, B] = useState("INR"),
    [n, N] = useState(100),
    [country, H] = useState("Japan"),
    links = {
      Japan: "https://www.mofa.go.jp/j_info/visit/visa/",
      Singapore: "https://www.ica.gov.sg/",
      France: "https://france-visas.gouv.fr/",
      UAE: "https://u.ae/en/information-and-services/visa-and-emirates-id",
      Australia: "https://immi.homeaffairs.gov.au/",
      USA: "https://travel.state.gov/content/travel/en/us-visas.html",
    };
  return (
    <div className="tools-box">
      {visa ? (
        <>
          <Select
            title="Country"
            options={Object.keys(links)}
            value={country}
            set={H}
          />
          <Stage
            type="earth"
            className="visa-earth"
            focus={
              {
                Japan: [35, 139],
                Singapore: [1, 104],
                France: [48, 2],
                UAE: [25, 55],
                Australia: [-33, 151],
                USA: [38, -77],
              }[country]
            }
          >
            <div className="mini-earth" />
          </Stage>
          <p>
            Tourist entry depends on nationality and duration. Verify visa
            requirements with the{" "}
            <a className="blue" href={links[country]} target="_blank">
              official {country} portal ↗
            </a>
            .
          </p>
          <b>Practice checklist · Demo only</b>
          <div className="fares" key={country}>
            {[
              "Passport",
              "Photograph",
              "Itinerary",
              "Proof of funds",
              "Accommodation",
            ].map((t) => (
              <label key={t}>
                <input type="checkbox" /> {t}
              </label>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="fares">
            <label>
              Amount
              <input
                type="number"
                min="0"
                value={n}
                onChange={(e) => N(Math.max(0, e.target.value))}
              />
            </label>
            <Select
              title="From"
              value={a}
              set={A}
              options={Object.keys(rates)}
            />
            <button
              onClick={() => {
                spin((v) => v + 180);
                A(b);
                B(a);
              }}
            >
              <motion.span
                className="block"
                animate={{ rotate: angle }}
                transition={{ duration: off ? 0 : 0.35 }}
              >
                <ArrowLeftRight />
              </motion.span>
            </button>
            <Select title="To" value={b} set={B} options={Object.keys(rates)} />
            <h2>
              <Amount value={(n * fx[b]) / fx[a]} /> {b}
            </h2>
          </div>
          <Converter a={a} b={b} rate={fx[b] / fx[a]} n={n} change={N} />1 {a} ={" "}
          {(fx[b] / fx[a]).toFixed(5)} {b} · {updated} ·{" "}
          <a href="https://www.exchangerate-api.com">ExchangeRate-API</a>
        </>
      )}
    </div>
  );
}

function Converter({ a, b, n, rate, change }) {
  const flags = {
    INR: "🇮🇳",
    USD: "🇺🇸",
    EUR: "🇪🇺",
    GBP: "🇬🇧",
    AED: "🇦🇪",
    JPY: "🇯🇵",
    AUD: "🇦🇺",
    SGD: "🇸🇬",
  };
  const max = 10 ** Math.max(2, Math.ceil(Math.log10(Math.max(1, n))));
  return (
    <div className="graph">
      <span key={a + b}>
        {flags[a]} {a} → {flags[b]} {b}
      </span>
      <svg
        viewBox="0 0 360 55"
        preserveAspectRatio="none"
        aria-label="Amount vs converted value"
      >
        <path fill="#0285ff22" stroke="#0886ff" d="M1 51 L359 4 V51Z" />
        <circle
          cx={2 + (356 * n) / max}
          cy={51 - (47 * n) / max}
          fill="#006bea"
          r="4"
        />
      </svg>
      <input
        aria-label="Conversion amount"
        type="range"
        max={max}
        min={0}
        value={n}
        onChange={(e) => change(+e.target.value)}
      />
      <small>
        0 – {max.toLocaleString()} {a} · {(n * rate).toFixed(2)} {b}
      </small>
    </div>
  );
}
export { Engine };
