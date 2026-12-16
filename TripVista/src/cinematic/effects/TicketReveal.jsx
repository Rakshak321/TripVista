import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle, Plane, Luggage } from "lucide-react";
import {
  cats,
  icons,
  fmt,
  useApp,
  trip,
  img,
  fresh,
  plus,
  date,
} from "../../../model";
import Stage from "../camera/Stage";
import Film from "../environments/Film";
import { landscapes, films } from "../../config/cinematicScenes";
import { guide } from "../../config/destinations";
export function JourneySteps({ step, k }) {
  const Icon = icons[k] || Plane;
  return (
    <div
      className={"check-route" + (step === 4 ? " complete" : "")}
      style={{ "--progress": step * 25 + "%" }}
    >
      <div className="track">
        <Icon />
      </div>
      {["Review", "Travellers", "Payment", "Gate", "Success"].map((s, i) => (
        <b aria-current={i === step ? "step" : undefined} key={s}>
          {s}
        </b>
      ))}
    </div>
  );
}
export function Suitcase() {
  return (
    <div className="suitcase" aria-hidden="true">
      <div />
      <i />
      <b>TV</b>
    </div>
  );
}
export function fly(p) {
  if (document.documentElement.classList.contains("still")) return;
  const origin = document.activeElement?.getBoundingClientRect(),
    cart = document.querySelector("header .cart");
  if (!cart) return;
  const rect = cart.getBoundingClientRect(),
    photo = new Image();
  photo.src = img(p.pic, 640);
  photo.className = "flying-photo";
  document.body.appendChild(photo);
  const x = origin?.x || innerWidth / 2,
    y = origin?.y || innerHeight / 2;
  const move = (x, y, r, s) =>
    "translate(" + x + "px," + y + "px) rotate(" + r + "deg) scale(" + s + ")";
  const flight = photo.animate(
    [
      { transform: move(x, y, 0, 1) },
      { transform: move((x + rect.x) / 2, Math.max(80, y * 0.32), 16, 0.72) },
      { transform: move(rect.x - 16, rect.y - 10, 0, 0.08), opacity: 0 },
    ],
    { duration: 740, easing: "ease-in-out" },
  );
  flight.onfinish = flight.oncancel = () => photo.remove();
  cart.classList.remove("packed");
  void cart.offsetWidth;
  cart.classList.add("packed");
}
function labels(p, i) {
  const seat =
    p.seats?.[i] ??
    (p.k === 0
      ? 12 + Math.floor(i / 6) + String.fromCharCode(65 + (i % 6))
      : p.k === 4
        ? "B1 / " + (i + 1)
        : "—");
  return [p.k === 0 ? p.Class : p.room || p.type || cats[p.k], String(seat)];
}
export async function qr(id) {
  const { default: QRCode } = await import("qrcode");
  return QRCode.toDataURL(
    "TripVista DEMO / " + id + " / Not valid for travel",
    { margin: 1, width: 160 },
  );
}
export function BoardingPass({ r }) {
  const { city } = useApp(),
    [code, set] = useState();
  useEffect(() => {
    qr(r.id).then(set);
  }, [r.id]);
  return r.items.map((p, i) => {
    const Icon = icons[p.k] || Plane,
      people = r.travellers?.[i] || [];
    return (
      <section className="boarding-pass" key={p.id}>
        <div className="pass-head">
          TripVista <span>{cats[p.k]} · SIMULATED</span>
        </div>
        <div className="pass-body">
          <div className="pass-main">
            <div className="flight-code">
              <b>{city(p.from).code || p.from}</b>
              <i>
                <Icon />
              </i>
              <b>{city(p.to).code || p.to}</b>
            </div>
            <p>
              {p.from} → {p.to} · {p.name}
            </p>
            <h3>
              {fmt(p.start)} · {r.id}
            </h3>
            {people.map((t, j) => {
              const [tier, seat] = labels(p, j);
              return (
                <div className="passenger" key={j}>
                  <b>{t["Full name"]}</b>
                  <span>
                    {tier} · Seat {seat}
                  </span>
                </div>
              );
            })}
            <small>{trip(p)}</small>
          </div>
          <div className="stub">
            <div className="stamp">{r.status}</div>
            {code && <img src={code} alt="Demo QR code" />}
            <small>Not valid for travel</small>
          </div>
        </div>
      </section>
    );
  });
}
export async function ticketPdf(r) {
  const [{ jsPDF }, code] = await Promise.all([import("jspdf"), qr(r.id)]);
  const pdf = new jsPDF();
  const text = (value, x, y, size = 11) =>
    pdf
      .setFontSize(size)
      .text(String(value).replaceAll("→", " to ").replaceAll("·", " / "), x, y);
  for (let [i, p] of r.items.entries()) {
    const people = r.travellers?.[i] || [];
    for (let j = 0; j < Math.max(1, people.length); j += 12) {
      if (i || j) pdf.addPage();
      pdf.setFillColor(13, 39, 68).roundedRect(14, 15, 182, 34, 4, 4, "F");
      pdf.setTextColor(255, 255, 255);
      text("TripVista", 22, 35, 22);
      text("SIMULATED   /   " + r.status, 134, 33);
      pdf.setTextColor(13, 39, 68);
      text(p.from + "  to  " + p.to, 22, 67, 18);
      text(cats[p.k] + "  /  " + p.name, 22, 80);
      text(r.id + "  /  " + fmt(p.start), 22, 91);
      pdf.addImage(code, "PNG", 151, 56, 33, 33);
      pdf
        .setDrawColor(146, 171, 193)
        .setLineDashPattern([2, 2], 0)
        .line(18, 99, 191, 99);
      text("TRAVELLER", 22, 111, 9);
      text("CLASS / TYPE", 101, 111, 9);
      text("SEAT", 161, 111, 9);
      people.slice(j, j + 12).forEach((t, n) => {
        let y = 122 + n * 8;
        const [tier, seat] = labels(p, n + j);
        text(t["Full name"].slice(0, 39), 22, y);
        text(tier.slice(0, 26), 101, y);
        text(seat, 161, y);
      });
      text(
        "Order total  INR " +
          r.total +
          "  /  " +
          r.method +
          "  /  " +
          r.created,
        22,
        239,
      );
      text(
        "Demo receipt only. No payment collected. Not valid for travel.",
        22,
        254,
        10,
      );
    }
  }
  pdf.save(r.id + ".pdf");
}
export function TripJournal({ bookings, status }) {
  const { city, wish, M, search } = useApp();
  const trips = bookings
    .filter((r) => r.status !== "Cancelled")
    .flatMap((r) => r.items)
    .sort((a, b) => a.start.localeCompare(b.start));
  const next = trips.find((p) => p.start >= plus(0)),
    past = bookings
      .filter((r) => status(r) === "Completed Trips")
      .flatMap((r) => r.items),
    c = city(next?.to || "Goa");
  const coords = (name) => {
    const x = city(name);
    return [+x.lat, +x.lng];
  };
  const routes = React.useMemo(
    () => trips.map((p) => [coords(p.from), coords(p.to)]),
    [bookings.map((r) => r.id + r.status).join()],
  );
  return (
    <>
      <div className="journal">
        <Film photo={c.img} id={landscapes[c.name]} />
        <div>
          <small>{next ? "Next departure" : "Plan your next trip"}</small>
          <h2>{c.name}</h2>
          {next ? (
            <p>
              {Math.round((date(next.start) - date(plus(0))) / 86400000)} days
              to go
            </p>
          ) : (
            <button onClick={() => search(fresh(3))}>Explore packages →</button>
          )}
        </div>
        <Stage type="earth" routes={routes} focus={coords(c.name)}>
          <div className="mini-earth" />
        </Stage>
      </div>
      <h3>
        Digital passport · {new Set(past.map((p) => p.to)).size} places visited
      </h3>
      <div className="fares">
        {past.map((p) => (
          <button
            className="memory"
            key={p.id}
            onClick={() => M(<Memory p={p} />)}
          >
            <img src={img(city(p.to).img, 640)} alt="" />
            <span className="stamp">{p.to}</span>
          </button>
        ))}
        {!past.length && (
          <small>Completed journeys will appear here as travel memories.</small>
        )}
      </div>
      <Link to="/wishlist" className="blue">
        Saved itineraries & wishlist ({wish.length}) →
      </Link>
    </>
  );
}
export function Memory({ p }) {
  const { city } = useApp(),
    c = city(p.to),
    [, a, b, food] = guide(c);
  return (
    <div className="stack">
      <h2>
        {p.to} · {fmt(p.start)}
      </h2>
      <div className="gallery">
        <Film photo={c.img} id={landscapes[p.to]} />
      </div>
      {[p.from + " → " + p.to, a, b, food].map((s, i) => (
        <div key={i} className="day">
          {s}
        </div>
      ))}
      <small>Illustrative journey highlights</small>
    </div>
  );
}
