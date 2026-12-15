import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { UserRound } from "lucide-react";
import toast from "react-hot-toast";
import { plus, fresh, useApp, saved, round } from "./model.jsx";
import WindowShade from "./src/cinematic/effects/WindowShade";
import {
  TripJournal,
  Memory,
  ticketPdf,
} from "./src/cinematic/effects/TicketReveal";
function Auth({ initial = "login" }) {
  let { login, db, update, loc, nav, M } = useApp(),
    [mode, A] = useState(initial),
    [show, H] = useState(false),
    [pw, P] = useState(""),
    [identity, I] = useState(""),
    signup = mode === "signup",
    reset = mode === "reset",
    normal = mode === "login",
    otp = mode === "otp";
  function submit(e) {
    e.preventDefault();
    let d = Object.fromEntries(new FormData(e.target));
    if (mode === "forgot") {
      I(d.contact);
      return A("otp");
    }
    if (otp)
      return d.code === "123456" ? A("reset") : toast.error("Incorrect code");
    if ((signup || reset) && d.password !== d.confirm)
      return toast.error("Passwords do not match");
    if (reset) {
      toast.success("Demo reset completed");
      A("login");
      return;
    }
    let id = d.contact.toLowerCase(),
      u = db.Users.find((x) => x.id === id || x.phone === id);
    if (signup && u) return toast.error("Account exists");
    let profile = u || {
      id,
      name: d.name || id.split("@")[0],
      phone: d.phone,
      created: plus(0),
    };
    if (!u) update("Users", [...db.Users, profile]);
    login({ ...profile, admin: false }, !!d.remember, signup);
    if (signup && !["/login", "/signup", "/forgot"].includes(loc.pathname))
      M(<Welcome name={profile.name} />);
    else toast.success("Signed in");
  }
  return (
    <div className="auth-shell">
      <WindowShade />
      <form
        className={"box auth stack " + (signup ? "signup" : "")}
        onSubmit={submit}
        key={mode}
      >
        <h2>
          {
            {
              signup: "Create Account",
              login: "Login to TripVista",
              forgot: "Forgot password",
              reset: "Reset password",
              otp: "Verify OTP",
            }[mode]
          }
        </h2>
        <small>
          Simulation only. Use fictional details. No credentials are saved or
          verified.
        </small>
        {signup && (
          <input name="name" placeholder="Full name" required minLength={3} />
        )}
        {!reset && !otp && (
          <label className="floating">
            <input
              name="contact"
              placeholder={signup ? "Email address" : "Email or mobile number"}
              type={signup ? "email" : "text"}
              pattern={signup ? undefined : "[0-9]{10}|[^ @]+@[^ @]+[.][^ @]+"}
              required
            />
            <span>{signup ? "Email address" : "Email or mobile number"}</span>
          </label>
        )}
        {signup && (
          <input
            name="phone"
            placeholder="Mobile number"
            pattern="[0-9]{10}"
            required
          />
        )}
        {(normal || signup || reset) && (
          <>
            <label className="floating">
              <input
                name="password"
                type={show ? "text" : "password"}
                placeholder="Demo password (8+ characters)"
                minLength={8}
                required
                onChange={(e) => P(e.target.value)}
              />
              <span>Demo password (8+ characters)</span>
            </label>
            <label>
              <input type="checkbox" checked={show} onChange={() => H(!show)} />{" "}
              Show password
            </label>
            {!normal && (
              <>
                <label>
                  Demo password strength{" "}
                  <meter
                    max={4}
                    value={
                      [
                        pw.length >= 8,
                        /[A-Z]/.test(pw),
                        /[0-9]/.test(pw),
                        /[^a-z0-9]/i.test(pw),
                      ].filter(Boolean).length
                    }
                  />
                </label>{" "}
                <input
                  required
                  name="confirm"
                  placeholder="Confirm password"
                  type="password"
                />
              </>
            )}
          </>
        )}
        {signup && (
          <label>
            <input required type="checkbox" /> I accept the demo terms and
            conditions
          </label>
        )}
        {normal && (
          <div className="line">
            <label>
              <input type="checkbox" name="remember" /> Remember me
            </label>
            <button type="button" onClick={() => A("forgot")}>
              Forgot password?
            </button>
          </div>
        )}
        {otp && (
          <>
            Demo code for {identity} is 123456
            <input name="code" required placeholder="Enter OTP" />
          </>
        )}
        <button className="primary">
          {
            {
              login: "Login",
              signup: "Create Account",
              forgot: "Send demo OTP",
              otp: "Verify",
              reset: "Reset password",
            }[mode]
          }
        </button>
        {normal && (
          <div className="line blue">
            <button
              type="button"
              onClick={() => login({ name: "Aarav Sharma", id: "demo" })}
            >
              Demo Login
            </button>
            <button
              type="button"
              onClick={() => login({ name: "Admin", id: "admin", admin: true })}
            >
              Demo Admin
            </button>
          </div>
        )}
        <button
          className="blue"
          type="button"
          onClick={() => A(normal ? "signup" : "login")}
        >
          {normal ? "Create Account" : "Back to login"}
        </button>
      </form>
    </div>
  );
}
function Logout() {
  let { login, nav } = useApp();
  return (
    <button
      onClick={() => {
        if (confirm("Log out?")) {
          login(null);
          nav("/");
        }
      }}
    >
      Logout
    </button>
  );
}
const pages = [
  "Overview",
  "My Profile",
  "Edit Profile",
  "My Trips",
  "Upcoming Trips",
  "Completed Trips",
  "Cancelled Trips",
  "Wishlist",
  "Payment History",
  "My Reviews",
  "Notifications",
  "Account Settings",
];
function Account() {
  let { page = "Overview" } = useParams(),
    { user, db, update, login, nav, money, search, M } = useApp(),
    bookings = db.Bookings.filter((r) => r.owner === user.id),
    status = (r) =>
      r.status === "Cancelled"
        ? "Cancelled Trips"
        : (r.items
              .map((x) =>
                round(x) ? x.end : x.k === 3 ? plus(x.i + 3, x.start) : x.start,
              )
              .sort()
              .at(-1) || r.start) < plus(0)
          ? "Completed Trips"
          : "Upcoming Trips",
    overview = page === "Overview",
    [prefs, V] = saved("prefs" + user.id, true);
  return (
    <main className="wrap body split">
      <aside className="box stack">
        <span className="avatar">{user.name.slice(0, 1)}</span>
        <h3>{user.name}</h3>
        {pages.map((p) => (
          <Link
            key={p}
            className={p === page ? "blue" : ""}
            to={p === "Wishlist" ? "/wishlist" : "/account/" + p}
          >
            {p}
          </Link>
        ))}
        <Logout />
      </aside>
      <section className="box stack">
        <h2>{overview ? "Welcome, " + user.name : page}</h2>
        {overview && (
          <>
            <TripJournal bookings={bookings} status={status} />
            <div className="tiles">
              {pages.slice(3, 7).map((p) => (
                <div className="tile" key={p}>
                  {p} ·{" "}
                  {
                    bookings.filter((r) => p === "My Trips" || p === status(r))
                      .length
                  }
                </div>
              ))}
            </div>
            Demo spending{" "}
            {money(
              bookings.reduce(
                (a, r) => a + (r.status === "Cancelled" ? 0 : r.total),
                0,
              ),
            )}
            <button className="blue" onClick={() => search(fresh(3))}>
              Recommended · Discover Goa →
            </button>
          </>
        )}
        {page === "My Profile" && (
          <>
            {user.name} · {user.id}
            <Link to="/account/Edit Profile">Edit Profile</Link>
          </>
        )}
        {page === "Edit Profile" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              let u = { ...user, name: e.target.full.value };
              update(
                "Users",
                db.Users.map((x) => (x.id === u.id ? u : x)),
              );
              login(
                u,
                !!localStorage.getItem("tv.user") &&
                  localStorage.getItem("tv.user") !== "null",
              );
              toast.success("Saved");
            }}
          >
            <input name="full" defaultValue={user.name} required />
            <button className="primary">Save</button>
          </form>
        )}
        {page === "Account Settings" && (
          <label>
            <input type="checkbox" checked={prefs} onChange={() => V(!prefs)} />{" "}
            Booking notifications
          </label>
        )}
        {page === "My Reviews" && (
          <>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                update("Reviews", [
                  {
                    owner: user.id,
                    name: user.name,
                    text: e.target.review.value,
                    rating: e.target.rating.value,
                  },
                  ...db.Reviews,
                ]);
                e.target.reset();
              }}
            >
              <input name="review" required placeholder="Your review" />
              <input
                type="number"
                name="rating"
                min="1"
                max="5"
                defaultValue={5}
              />
              <button className="primary">Add review</button>
            </form>
            {db.Reviews.filter((r) => r.owner === user.id).map((r, i) => (
              <p key={i}>{r.text}</p>
            ))}
          </>
        )}
        {(overview ||
          page.includes("Trips") ||
          page === "Payment History" ||
          (page === "Notifications" && prefs)) && (
          <>
            {!bookings.length && "No bookings yet."}
            {bookings
              .filter(
                (r) => !pages.slice(4, 7).includes(page) || status(r) === page,
              )
              .map((r) => (
                <div key={r.id} className="tile stack">
                  <b>
                    {r.name} · {r.status} · {money(r.total)}
                  </b>
                  {r.start} · {r.method}
                  <Link className="blue" to={"/receipt/" + r.id}>
                    View booking & receipt
                  </Link>
                  {r.items.length > 0 && (
                    <button className="blue" onClick={() => ticketPdf(r)}>
                      Download tickets
                    </button>
                  )}
                  {status(r) === "Completed Trips" &&
                    r.items.map((p) => (
                      <button key={p.id} onClick={() => M(<Memory p={p} />)}>
                        Relive {p.to} →
                      </button>
                    ))}
                  {status(r) === "Upcoming Trips" && r.start > plus(0) && (
                    <button
                      onClick={() =>
                        confirm("Cancel this demo booking?") &&
                        update(
                          "Bookings",
                          db.Bookings.map((x) =>
                            x === r ? { ...r, status: "Cancelled" } : x,
                          ),
                        )
                      }
                    >
                      Cancel booking
                    </button>
                  )}
                </div>
              ))}
          </>
        )}
      </section>
    </main>
  );
}

export { Auth, Logout, Account, pages };

export function Welcome({ name }) {
  const { M } = useApp();
  return (
    <div className="welcome-pass stack">
      <h3>TripVista · Welcome aboard</h3>
      <h2>{name}</h2>
      <div className="stamp">Member</div>
      <p>Demo boarding pass · {plus(0)}</p>
      <button className="primary" onClick={() => M(null)}>
        Start exploring
      </button>
    </div>
  );
}
