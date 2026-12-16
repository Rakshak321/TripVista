import React, { useState, useRef } from "react";
import { ChevronLeft, ChevronRight, Copy } from "lucide-react";
import toast from "react-hot-toast";
import { Swiper, SwiperSlide } from "swiper/react";
import { cats, themes, fmt, fresh, useApp, img, product } from "./model.jsx";
import { Horizon } from "./src/cinematic/environments/Horizon";
import {
  Earth,
  Compass,
  TreePalm,
  TentTree,
  Church,
  FerrisWheel,
  Bird,
  Wallet,
  MountainSnow,
  Landmark,
  Backpack,
  Heart,
  CalendarDays,
  PlaneTakeoff,
  Quote,
  ArrowRight,
} from "lucide-react";
import { useMotionState } from "./src/hooks/useHeroAnimation";
const themeIcons = [
  Heart,
  TentTree,
  FerrisWheel,
  Backpack,
  TreePalm,
  MountainSnow,
  Bird,
  Landmark,
  Church,
  CalendarDays,
  Earth,
  Wallet,
];
const themePlaces = [
  "Maldives",
  "Ladakh",
  "Kerala",
  "Goa",
  "Andaman",
  "Manali",
  "Kerala",
  "Rajasthan",
  "Jaipur",
  "Ooty",
  "Switzerland",
  "Jaipur",
];
import DynamicHero from "./src/components/hero/DynamicHero";
import { Card } from "./Listings.jsx";
import { DestinationCard } from "./src/cinematic/transitions/SharedImageTransition";
import { featured } from "./src/config/destinations";
import {
  useScrollCamera,
  Chapter,
  Atlas,
} from "./src/cinematic/camera/ScrollCamera";
function Rail({ title, children, controls, num = 3 }) {
  let ref = useRef();
  const { off } = useMotionState();
  const [locked, lock] = useState(false);
  return (
    <section
      className={
        "box rail" + (title.startsWith("Traveller Reviews") ? " reviews" : "")
      }
    >
      <div className="railhead">
        <h2>{title}</h2>
        {controls}
        {!locked && (
          <div className="arrows">
            <button
              aria-label="Previous"
              className="circle"
              onClick={() => ref.current.slidePrev()}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Next"
              className="circle"
              onClick={() => ref.current.slideNext()}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      <Swiper
        speed={off ? 0 : 450}
        onLock={() => lock(true)}
        onUnlock={() => lock(false)}
        onSwiper={(s) => (ref.current = s)}
        rewind
        spaceBetween={18}
        slidesPerView={1.06}
        breakpoints={{
          680: { slidesPerView: 2 },
          1040: { slidesPerView: num },
        }}
      >
        {children.map((x, i) => (
          <SwiperSlide key={i}>{x}</SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
function Landing() {
  let { recent, R, M, db, go, search, money, loc, lang } = useApp(),
    [tab, T] = useState("All Offers"),
    dest = db.Destinations,
    offers = [
      ["Flights", 4, "Save up to 15% on domestic flights", "SUMMER15"],
      ["Hotels", 12, "Get 10% off on luxury stays", "TRAVEL10"],
      ["Holidays", 7, "Flat ₹500 off on holiday packages", "WELCOME500"],
      ["Buses", 1, "Save 10% on bus tickets", "TRAVEL10"],
      ["Trains", 18, "Save ₹500 on train travel", "WELCOME500"],
      ["Cabs", 15, "Enjoy 15% off on cabs", "SUMMER15"],
    ],
    month = new Date().getMonth(),
    start = [10, 11, 0, 1].includes(month) ? 0 : 1;
  const ref = useScrollCamera();
  const cards = (a) => a.map((c) => <DestinationCard key={c.name} c={c} />);
  const rank = (n) => (featured.includes(n) ? featured.indexOf(n) : 99);
  return (
    <>
      <main className="wrap landing" ref={ref}>
        <DynamicHero initial={loc.state?.q} lang={lang} />
        <Horizon type="aerial">
          {recent.length > 0 && (
            <section className="box fares history-glass">
              <b>Recent searches</b>
              {recent.map((r, i) => (
                <button key={i} onClick={() => search(r)}>
                  {cats[r.k]} · {r.to} · {fmt(r.start)}
                </button>
              ))}
              <button onClick={() => R([])}>Clear</button>
            </section>
          )}
          <Rail title="Popular destinations" num={4}>
            {cards([...dest].sort((a, b) => rank(a.name) - rank(b.name)))}
          </Rail>
        </Horizon>
        <Horizon type="offers">
          <Rail
            title="Special Offers"
            controls={
              <div className="tabs">
                {["All Offers", ...offers.map((o) => o[0])].map((t) => (
                  <button
                    className={t === tab ? "active" : ""}
                    key={t}
                    onClick={() => T(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            }
          >
            {offers
              .filter((o) => tab === "All Offers" || o[0] === tab)
              .map(([type, pic, title, code]) => (
                <article key={type} className="offer">
                  <img loading="lazy" alt="" src={img(pic, 640)} />
                  <div>
                    <small>{type.toUpperCase()}</small>
                    <button
                      title="View offer details and expiry"
                      className="offerTitle"
                      onClick={() =>
                        M(
                          <>
                            <h2>{title}</h2>
                            <p>
                              Apply {code} in your cart for one demo order.
                              Valid across services until 31 December{" "}
                              {new Date().getFullYear()}. Cannot be combined.
                            </p>
                            <button
                              className="primary"
                              onClick={() =>
                                go(
                                  "results",
                                  fresh(
                                    type === "Holidays"
                                      ? 3
                                      : cats.indexOf(type),
                                  ),
                                )
                              }
                            >
                              View {type}
                            </button>
                          </>,
                        )
                      }
                    >
                      {title}
                    </button>
                    <button
                      className="code"
                      onClick={() =>
                        navigator.clipboard
                          .writeText(code)
                          .then(() => toast.success("Coupon copied"))
                          .catch(() => toast(code))
                      }
                    >
                      {code}
                      <Copy size={13} />
                    </button>
                  </div>
                </article>
              ))}
          </Rail>
        </Horizon>
        <Horizon type="sea">
          <Chapter index={0} />
          <Rail title="Trending Holiday Packages">
            {dest.slice(0, 8).map((c, i) => (
              <Card key={c.name} p={product(fresh(3, c.name), i % 4, db)} />
            ))}
          </Rail>
          <section className="by-theme">
            <h2>Explore by category</h2>
            <div className="tiles">
              {themes.map((t, i) => (
                <button
                  key={t}
                  onClick={() =>
                    search({
                      ...fresh(
                        3,
                        dest.find((c) => c.name === themePlaces[i])?.name ||
                          dest[i % dest.length]?.name,
                      ),
                      Theme: t,
                    })
                  }
                >
                  {React.createElement(themeIcons[i] || Compass, { size: 20 })}
                  {t}
                </button>
              ))}
            </div>
          </section>
        </Horizon>
        <Horizon type="road">
          <Chapter index={1} />
        </Horizon>
        <Horizon type="resort">
          <Rail title="Recommended Hotels">
            {db.Hotels.map((x, i) => (
              <Card
                key={i}
                p={product(fresh(1, recent[0]?.to || "Goa"), i, db)}
              />
            ))}
          </Rail>
        </Horizon>
        <Horizon type="rail">
          <Chapter index={2} />
        </Horizon>
        <Horizon type="air">
          <section className="flight-deals">
            <h2>Popular flight routes</h2>
            <div className="tiles">
              {[
                "Mumbai Delhi",
                "Delhi Goa",
                "Mumbai Bangalore",
                "Pune Jaipur",
                "Delhi Manali",
                "Mumbai Dubai",
              ].map((r) => {
                let [f, t] = r.split(" "),
                  p = product(fresh(0, t, f), 0, db);
                return (
                  <button key={r} onClick={() => search(p)}>
                    <span>
                      <PlaneTakeoff size={20} /> {f} <ArrowRight size={17} />{" "}
                      {t}
                    </span>
                    <small>
                      {p.duration} · {money(p.price)}
                    </small>
                  </button>
                );
              })}
            </div>
          </section>

          <Rail
            title={
              "Best Places in " +
              new Date().toLocaleString("en", { month: "long" })
            }
          >
            {cards(dest.filter((_, i) => i % 2 === start).slice(0, 6))}
          </Rail>
        </Horizon>
        <Horizon type="night">
          <Atlas />
        </Horizon>
        <Horizon type="stars">
          <Rail title="Traveller Reviews · Demo">
            {db.Reviews.map((r) => (
              <div className="tile" key={r.name}>
                <b>
                  <span className="avatar">{r.name.slice(0, 1)}</span> {r.name}{" "}
                  · ★ {r.rating}
                </b>
                <p>
                  <Quote size={20} />
                  {r.text}
                </p>
              </div>
            ))}
          </Rail>
          <Rail title="Travel Guides">
            {db.Blogs.map((r, i) => (
              <button
                className="text-left"
                key={r.name}
                onClick={() =>
                  M(
                    <>
                      <h2>{r.name}</h2>
                      <p>{r.text}</p>
                    </>,
                  )
                }
              >
                <img
                  loading="lazy"
                  alt=""
                  className="banner"
                  src={img(dest[i]?.img, 640)}
                />
                <h3>{r.name}</h3>Read more →
              </button>
            ))}
          </Rail>
          <form
            className="box fares newsletter"
            onSubmit={(e) => {
              e.preventDefault();
              toast.success("Demo subscription confirmed");
              e.target.reset();
            }}
          >
            <h3>Travel deals in your inbox</h3>
            <input required type="email" placeholder="Email address" />
            <button className="primary">Subscribe</button>
          </form>
        </Horizon>
      </main>
    </>
  );
}

export { Landing };
