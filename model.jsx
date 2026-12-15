import React, { useState, useEffect, useContext, createContext } from "react";
import {
  Plane,
  Hotel,
  House,
  TreePalm,
  TrainFront,
  BusFront,
  Car,
  Camera,
  BookOpenText,
  ArrowLeftRight,
} from "lucide-react";
import data from "./data.json";
const cats = [
    "Flights",
    "Hotels",
    "Villas & Homestays",
    "Holiday Packages",
    "Trains",
    "Buses",
    "Cabs",
    "Tours & Activities",
    "Visa Information",
    "Currency Converter",
  ],
  icons = [
    Plane,
    Hotel,
    House,
    TreePalm,
    TrainFront,
    BusFront,
    Car,
    Camera,
    BookOpenText,
    ArrowLeftRight,
  ];
const themes =
  "Honeymoon|Adventure|Family Vacation|Solo Travel|Beach Holidays|Mountain Trips|Wildlife|Heritage|Religious Tourism|Weekend Getaways|International Trips|Budget Trips".split(
    "|",
  );
const date = (d) => new Date(d + "T12:00:00"),
  iso = (d) => d.toLocaleDateString("sv-SE"),
  plus = (n, d = iso(new Date())) => {
    let x = date(d);
    x.setDate(x.getDate() + n);
    return iso(x);
  },
  fmt = (d) =>
    date(d).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "2-digit",
    });
const fresh = (k = 0, to = k === 0 ? "Mumbai" : "Goa", from = "Delhi") => ({
  k,
  to,
  from,
  start: plus(7),
  end: plus(10),
  Adults: 1,
  Children: 0,
  Infants: 0,
  Rooms: 1,
  Bedrooms: 1,
  mode: "One Way",
  Class: "Economy",
  fare: "Regular",
  legs: [],
  seats: [],
});
const rows = (a) => a.map((name, i) => ({ name, id: i ? "admin" : "demo" })),
  seed = {
    Users: rows(["Aarav Sharma", "Admin"]),
    Destinations: data.cities.map((c) => {
      let [name, code, img, lat, lng] = c.split(" ");
      return { name, code, img, lat, lng };
    }),
    ...Object.fromEntries(
      data.inventory.map((a, i) => [
        cats[i],
        a.map((name, j) => ({
          name,
          price:
            [3899, 3200, 4500, 12999, 950, 650, 1800, 799][i] +
            j * [550, 850, 700, 3400, 300, 150, 700, 200][i],
        })),
      ]),
    ),
    Bookings: [],
    Coupons: [
      { name: "TRAVEL10", value: "10%" },
      { name: "WELCOME500", value: "500" },
      { name: "SUMMER15", value: "15%" },
    ],
    Reviews: data.reviews,
    Blogs: data.blogs,
    "Contact Queries": [],
    Reports: [],
    Settings: [],
  };
const AuthContext = createContext(),
  useApp = () => useContext(AuthContext);

// An interrupted browser write or a truncated search link should not prevent
// the rest of the app from rendering.
function parseJSON(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function readSaved(key, storage = localStorage) {
  return parseJSON(storage.getItem("tv." + key));
}

export function readSearch(search) {
  const raw = new URLSearchParams(search).get("q");
  if (!raw) return fresh();
  const query = parseJSON(raw);
  const k = query?.k;
  if (!Number.isInteger(k) || k < 0 || k >= data.inventory.length) return null;
  const q = { ...fresh(k), ...query };
  if (
    ![q.from, q.to, q.start, q.end].every((v) => typeof v === "string") ||
    !Array.isArray(q.seats) ||
    !Array.isArray(q.legs) ||
    !q.legs.every((leg) => leg && typeof leg === "object")
  )
    return null;
  return q;
}

function saved(key, initial, storage = localStorage) {
  let [v, set] = useState(
    () =>
      readSaved(key, storage) ??
      (typeof initial === "function" ? initial() : initial),
  );
  useEffect(() => {
    storage.setItem("tv." + key, JSON.stringify(v));
  }, [v]);
  return [v, set];
}
const img = (i, size = 1600) =>
    window.tripPhotos?.[i || 1] || "/" + (i || 1) + "-" + size + ".webp",
  count = (q) => q.Adults + q.Children + q.Infants,
  stay = (q) => [1, 2].includes(q.k),
  round = (q) => stay(q) || q.mode === "Round Trip",
  nights = (q) =>
    Math.max(1, Math.round((date(q.end) - date(q.start)) / 86400000));
const rates = {
  INR: 1,
  USD: 0.012,
  EUR: 0.011,
  GBP: 0.009,
  AED: 0.043,
  JPY: 1.78,
  AUD: 0.018,
  SGD: 0.015,
};

const extras = [
  {},
  { "Price per night": ["Any", "5000", "8000"] },
  { "Property type": ["Any", "Villa", "Homestay"] },
  {
    Duration: ["Any", "3 nights", "4 nights", "5 nights", "6 nights"],
    Budget: ["Any", "15000", "20000", "30000"],
    Theme: ["Any", ...themes],
  },
  {
    Rail: ["3A", "2A", "1A", "Sleeper", "Chair Car"],
    Quota: ["General", "Tatkal", "Ladies"],
  },
  {
    Bus: ["Any", "AC Sleeper", "Non-AC Sleeper", "AC Seater", "Non-AC Seater"],
  },
  {
    Service: ["Outstation", "Local", "Airport transfer"],
    Cab: ["Any", "Hatchback", "Sedan", "SUV"],
  },
  { Activity: ["Any", ...data.inventory[7]], Budget: ["Any", "1000", "1500"] },
];
function product(q, i, db) {
  let { k, to, from, mode } = q,
    item = db[cats[k]][i] || { price: 0, name: "Unavailable" },
    a = db.Destinations.find((x) => x.name === from),
    b = db.Destinations.find((x) => x.name === to),
    dist =
      Math.round(Math.hypot((a?.lat - b?.lat) * 111, (a?.lng - b?.lng) * 96)) ||
      50,
    legs =
      mode === "Round Trip" ? 2 : mode === "Multi City" ? 1 + q.legs.length : 1,
    mins = 45 + Math.round(dist / 12) + (i % 3) * 65 - i * 4,
    time = (m) =>
      String(Math.floor(m / 60) % 24).padStart(2, "0") +
      ":" +
      String(m % 60).padStart(2, "0"),
    dep = 360 + i * 165,
    days = i + 3,
    rate = 4 + (i % 6) / 10,
    stars = 3 + (i % 3),
    type = [
      null,
      ["Hotel", "Resort"][i % 2],
      ["Villa", "Homestay"][i % 2],
      q.Theme && q.Theme !== "Any" ? q.Theme : themes[i],
      q.Rail || "3A",
      extras[5].Bus[i + 1],
      extras[6].Cab[i + 1],
      item.name,
    ][k],
    amenities = [
      "Wi-Fi",
      "Air conditioning",
      ...(i !== 2 ? ["Free cancellation", "Breakfast included"] : []),
      ...(i % 2 ? ["Swimming pool", "Parking"] : []),
    ],
    duration =
      k === 0
        ? Math.floor(mins / 60) + "h " + (mins % 60) + "m"
        : stay(q)
          ? nights(q) + " nights"
          : k === 3
            ? days + " nights"
            : k === 6
              ? dist + " km"
              : i + 3 + "h",
    price = Math.round(
      +item.price *
        (k === 0
          ? legs *
            [1, 1.4, 2, 3][
              ["Economy", "Premium Economy", "Business", "First Class"].indexOf(
                q.Class,
              )
            ] *
            (q.fare === "Regular" ? 1 : 0.9)
          : k === 4
            ? [1, 1.4, 2, 0.6, 0.8][extras[4].Rail.indexOf(type)] *
              (q.Quota === "Tatkal" ? 1.2 : 1)
            : k === 6
              ? legs
              : 1) +
        (k === 0
          ? dist * 0.65 + date(q.start).getDay() * 75
          : k === 6
            ? dist * (9 + i)
            : 0),
    ),
    qty = stay(q)
      ? q.Rooms * nights(q)
      : k === 6
        ? 1
        : k === 5 && q.seats.length
          ? q.seats.length
          : count(q),
    pic = [4, [5, 12, 17][i % 3], 17, b?.img, 18, 1, 15, b?.img][k],
    name = (k === 3 ? to + " " : "") + item.name + (stay(q) ? " · " + to : "");
  return {
    ...q,
    i,
    id: [k, i, from, to, q.start].join("-"),
    name,
    pic,
    price,
    qty,
    total: (price + (q.room === "Suite" ? 1500 : 0)) * qty,
    dep: time(dep),
    arr: time(dep + mins),
    mins,
    duration,
    rate,
    stars,
    type,
    amenities,
    stop: ["Non-stop", "1 stop", "2 stops"][i % 3],
    area: ["Centre", "Old Town", "Waterfront"][i % 3],
    refundable: stay(q) ? amenities.includes("Free cancellation") : i % 2 === 1,
  };
}
const trip = (q) =>
  [
    q.property,
    q.Service,
    q.time,
    q.Quota,
    q.Rail,
    q.k === 2 && q.Bedrooms + " bedroom(s)",
    !stay(q) && q.k !== 7 && q.from + " → " + q.to,
    q.start,
    round(q) && q.end,
    q.mode === "Multi City" &&
      q.legs.map((l) => l.from + " → " + l.to + " " + l.start).join(", "),
    count(q) + " traveller(s)",
    stay(q) && q.Rooms + " room(s)",
    q.seats?.length && "Seats " + q.seats.join(", "),
    q.k === 5 && (q.board || "Central station"),
    q.k === 5 && (q.drop || "Central station"),
  ]
    .filter(Boolean)
    .join(" · ");
function sum(cart, db, coupon) {
  let Subtotal = cart.reduce((a, b) => a + b.total, 0),
    v = String(db.Coupons.find((c) => c.name === coupon)?.value || 0),
    Discount = -Math.min(
      Subtotal,
      Math.max(
        0,
        (v.endsWith("%") ? (Subtotal * parseFloat(v)) / 100 : Number(v)) || 0,
      ),
    ),
    Tax = Math.round((Subtotal + Discount) * 0.05),
    Fees = cart.length * 49;
  return {
    Subtotal,
    Discount,
    Tax,
    Fees,
    Total: Math.round(Subtotal + Discount + Tax + Fees),
  };
}

export {
  cats,
  icons,
  themes,
  date,
  iso,
  plus,
  fmt,
  fresh,
  seed,
  AuthContext,
  useApp,
  saved,
  img,
  count,
  stay,
  round,
  nights,
  rates,
  extras,
  product,
  trip,
  sum,
};
