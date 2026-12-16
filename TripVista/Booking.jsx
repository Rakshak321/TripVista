import React, { useState, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { ShoppingCart, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { cats, plus, useApp, img, count, trip, sum } from "./model.jsx";
import { Select } from "./Controls.jsx";
import {
  JourneySteps,
  BoardingPass,
  ticketPdf,
  Suitcase,
} from "./src/cinematic/effects/TicketReveal";
import Film from "./src/cinematic/environments/Film";
import { films } from "./src/config/cinematicScenes";
import { AnimatePresence } from "framer-motion";
function Summary({ checkout = false }) {
  let { cart, money, coupon, K, nav, db } = useApp(),
    [code, T] = useState(coupon),
    s = sum(cart, db, coupon);
  return (
    <aside className="box stack sticky">
      <h3>Price summary · {cart.length}</h3>
      <div className="flex">
        <input
          placeholder="Coupon code"
          value={code}
          onChange={(e) => T(e.target.value.trim().toUpperCase())}
        />
        <button
          type="button"
          className="blue"
          onClick={() =>
            db.Coupons.some((c) => c.name === code)
              ? (K(code), toast.success("Coupon applied"))
              : toast.error("Invalid coupon")
          }
        >
          Apply
        </button>
      </div>
      {coupon && (
        <button
          type="button"
          onClick={() => {
            K("");
            T("");
          }}
        >
          {coupon} ×
        </button>
      )}
      {Object.entries(s).map(([f, v]) => (
        <div key={f} className="line">
          {f}
          <b key={v} className="ticker">
            {money(v)}
          </b>
        </div>
      ))}
      {!checkout && (
        <>
          <button className="primary" onClick={() => nav("/checkout")}>
            Proceed to Checkout
          </button>
          <Link to="/">Continue exploring</Link>
        </>
      )}
    </aside>
  );
}
function Basket({ wishlist }) {
  let { wish, W, cart, C, add, toggle, money, go, user } = useApp(),
    [removed, undo] = useState(null),
    items = wishlist ? wish : cart,
    remove = (p) => (wishlist ? W : C)(items.filter((x) => x.id !== p.id));
  return (
    <main className="wrap body">
      <h2>
        {wishlist ? "Wishlist" : "Your cart"} ({items.length})
      </h2>
      {removed && (
        <div className="line box undo" role="status">
          {removed.name} removed
          <button
            className="blue"
            onClick={() => {
              (wishlist ? W : C)((old) =>
                old.some((x) => x.id === removed.id) ? old : [...old, removed],
              );
              undo(null);
            }}
          >
            Undo
          </button>
        </div>
      )}
      {!items.length ? (
        <section className="box stack">
          <Suitcase />
          <h2>Your Next Adventure Is Waiting.</h2>
          <Link className="blue" to="/">
            Explore trips →
          </Link>
        </section>
      ) : (
        <div className="right">
          <div>
            <AnimatePresence>
              {items.map((p) => (
                <motion.section
                  layout
                  key={p.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -45 }}
                  className="box stack basket-ticket"
                >
                  <img className="banner" src={img(p.pic)} />
                  <b>
                    {cats[p.k]} · {p.name} · {p.to} · {money(p.total)}
                  </b>
                  {trip(p)} · {p.duration}
                  <div className="fares blue">
                    <button
                      onClick={() =>
                        go("details/" + p.i, {
                          ...p,
                          edit: wishlist ? null : p.id,
                        })
                      }
                    >
                      Edit details
                    </button>
                    <button
                      onClick={() => {
                        if (wishlist) {
                          if (p.start < plus(0))
                            return toast.error("Update dates first");
                          add(p);
                        } else if (!wish.some((x) => x.id === p.id)) {
                          toggle(p);
                          if (!user) return;
                        }
                        remove(p);
                      }}
                    >
                      {wishlist ? "Move to cart" : "Save for later"}
                    </button>
                    <button
                      onClick={() => {
                        undo(p);
                        remove(p);
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </motion.section>
              ))}
            </AnimatePresence>
            {wishlist && <button onClick={() => W([])}>Clear wishlist</button>}
          </div>
          {!wishlist && <Summary />}
        </div>
      )}
    </main>
  );
}

function Checkout() {
  let { user, cart, C, db, update, coupon, K, money, nav } = useApp(),
    [step, N] = useState(0),
    [busy, B] = useState(false),
    [fail, F] = useState(false),
    [method, T] = useState("UPI"),
    { register, handleSubmit } = useForm(),
    [error, E] = useState(false),
    steps = ["Review", "Travellers", "Contact", "Payment", "Confirmation"],
    total = sum(cart, db, coupon).Total,
    lock = useRef(false);
  if (!cart.length) return <Basket />;
  async function submit(d) {
    if (cart.some((p) => p.start < plus(0)))
      return toast.error("Update expired dates in cart");
    if (step < 3) return N(step + 1);
    if (lock.current) return;
    lock.current = true;
    B(true);
    if (fail) {
      B(false);
      lock.current = false;
      F(false);
      E(true);
      return toast.error("Demo payment failed");
    }
    try {
      let id = "TV" + crypto.randomUUID().slice(0, 8).toUpperCase(),
        record = {
          id,
          name: cart.map((p) => p.name).join(", "),
          owner: user.id,
          start: cart.map((p) => p.start).sort()[0],
          created: plus(0),
          items: cart,
          total,
          coupon,
          method,
          status: "Confirmed",
          travellers: d.people,
        };
      if (!(await update("Bookings", [record, ...db.Bookings])))
        throw new Error("Could not save this booking.");
      C([]);
      K("");
      nav("/receipt/" + id, { replace: true });
    } catch (error) {
      toast.error(error.message || "Could not save this booking.");
    } finally {
      B(false);
      lock.current = false;
    }
  }
  return (
    <main className="body wrap">
      <JourneySteps step={[0, 1, 1, 2][step]} k={cart[0].k} />
      <div className="checkpoint" key={step}>
        <Film
          photo={[22, 4, 2, 15][step]}
          id={[4642, 4204, 15919, 20211][step]}
        />
        <h2>
          {
            [
              "Airport entrance",
              "Passport check",
              "Contact details",
              "Digital payment",
            ][step]
          }
        </h2>
      </div>
      <form
        className="right"
        onSubmit={handleSubmit(submit, () =>
          toast.error("Complete all required fields"),
        )}
      >
        <section className="box stack">
          <h2>{steps[step]}</h2>
          <small>Use fictional traveller and contact information only.</small>
          {cart.map((p, i) => (
            <div key={p.id}>
              <b>
                {p.name} · {p.to}
              </b>
              <p>{trip(p)}</p>
              {step === 1 &&
                Array.from({ length: count(p) }, (_, j) => (
                  <fieldset className="tiles" key={j}>
                    <legend>Traveller {j + 1}</legend>
                    {["Full name", "Age", "Gender", "Nationality"].map((f) => (
                      <label key={f}>
                        {f}
                        <input
                          required
                          type={f === "Age" ? "number" : "text"}
                          min="0"
                          max="120"
                          pattern={f === "Age" ? undefined : ".*[^ ].*"}
                          {...register("people." + i + "." + j + "." + f, {
                            required: true,
                          })}
                        />
                      </label>
                    ))}
                  </fieldset>
                ))}
            </div>
          ))}
          {step === 2 &&
            ["Email", "Mobile", "Address", "City", "State", "PIN"].map((f) => (
              <label key={f}>
                {f}
                <input
                  type={f === "Email" ? "email" : "text"}
                  pattern={
                    f === "Mobile"
                      ? "[0-9]{10}"
                      : f === "PIN"
                        ? "[0-9]{6}"
                        : ".*[^ ].*"
                  }
                  required
                  {...register(f, { required: true })}
                />
              </label>
            ))}
          {step === 3 && (
            <>
              <Select
                title="Simulated payment"
                options={[
                  "UPI",
                  "Credit Card",
                  "Debit Card",
                  "Net Banking",
                  "Wallet",
                ]}
                value={method}
                set={T}
              />
              <p>Demo only · No money will be charged.</p>
              <label>
                <input
                  disabled={busy}
                  type="checkbox"
                  checked={fail}
                  onChange={() => F(!fail)}
                />{" "}
                Simulate payment failure
              </label>
            </>
          )}
          <div className="line">
            {step > 0 && (
              <button disabled={busy} type="button" onClick={() => N(step - 1)}>
                Back
              </button>
            )}
            <button
              key={step}
              disabled={busy}
              className={"primary " + (busy ? "animate-pulse" : "")}
            >
              {busy
                ? "Processing…"
                : step === 3
                  ? error
                    ? "Retry payment"
                    : "Pay " + money(total)
                  : "Continue"}
            </button>
          </div>
        </section>
        <div inert={busy}>
          <Summary checkout />
        </div>
      </form>
    </main>
  );
}
function Receipt() {
  let { id } = useParams(),
    { db, user, money } = useApp(),
    r = db.Bookings.find(
      (b) => b.id === id && (b.owner === user?.id || user?.admin),
    );
  if (!r) return <main className="wrap body">Booking unavailable</main>;
  const k = r.items[0]?.k || 0,
    valid = r.status === "Confirmed";
  return (
    <main className="wrap body receipt">
      {valid && <JourneySteps step={4} k={k} />}
      <section className="box stack">
        <div className="confirmation">
          <Film
            photo={[4, 5, 19, 24, 1, 20, 21, 23][k]}
            id={k === 0 ? 27988 : k === 4 ? 48925 : films[k]}
          />
          {valid && <CheckCircle size={47} />}
          <h2>{valid ? "Your Adventure Begins!" : "Booking " + r.status}</h2>
          <b>
            {r.status} · {money(r.total)} · Demo reservation
          </b>
          {valid && (
            <div className="sparkles">
              {Array.from({ length: 22 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: i * 4.5 + "%",
                    animationDelay: (i % 5) * 0.12 + "s",
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <BoardingPass r={r} />
        <p>
          {id} · {r.created} · {r.method} · No real payment or reservation
        </p>
        <div className="fares blue print:hidden">
          {r.items.length > 0 && (
            <button onClick={() => ticketPdf(r)}>Download PDF receipt</button>
          )}
          <button onClick={() => window.print()}>Print</button>
          <Link to="/account/My Trips">My Trips</Link>
          <Link to="/">Home</Link>
        </div>
      </section>
    </main>
  );
}

export { Basket, Checkout, Receipt };
