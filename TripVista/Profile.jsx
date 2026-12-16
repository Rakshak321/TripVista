import React from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { plus, fresh, useApp, round } from "./model.jsx";
import {
  TripJournal,
  Memory,
  ticketPdf,
} from "./src/cinematic/effects/TicketReveal";

const MyProperties = React.lazy(() =>
  import("./Property.jsx").then(({ MyProperties }) => ({
    default: MyProperties,
  })),
);

function Logout() {
  const { user, logout } = useApp();
  return (
    <button
      onClick={() => {
        if (
          confirm(
            user.demo
              ? "Log out and clear this temporary demo session?"
              : "Log out?",
          )
        )
          logout();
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
  "My Properties",
  "Wishlist",
  "Payment History",
  "My Reviews",
  "Notifications",
  "Account Settings",
];
function Account() {
  let { page = "Overview" } = useParams(),
    {
      user,
      db,
      update,
      editProfile,
      money,
      search,
      M,
      prefs,
      setPrefs,
      myReviews,
      setReviews,
      recovery,
    } = useApp(),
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
    overview = page === "Overview";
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
        {page === "My Properties" && <MyProperties />}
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
              const name = e.target.full.value.trim();
              if (!name) return toast.error("Enter your name");
              editProfile({ ...user, name });
              toast.success("Saved");
            }}
          >
            <label>
              Full name
              <input
                name="full"
                defaultValue={user.name}
                maxLength={80}
                required
              />
            </label>
            <button className="primary">Save</button>
          </form>
        )}
        {page === "Account Settings" && (
          <>
            <label>
              <input
                type="checkbox"
                checked={prefs}
                onChange={() => setPrefs(!prefs)}
              />{" "}
              Booking notifications
            </label>
            {recovery && (
              <details>
                <summary>Show password recovery code</summary>
                <p>
                  Keep this code somewhere private. You’ll need it if you forget
                  your password.
                </p>
                <code className="break-all">{recovery}</code>
              </details>
            )}
          </>
        )}
        {page === "My Reviews" && (
          <>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                setReviews([
                  {
                    owner: user.id,
                    name: user.name,
                    text: e.target.review.value,
                    rating: e.target.rating.value,
                  },
                  ...myReviews,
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
            {myReviews.map((r, i) => (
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
                      onClick={async () =>
                        confirm("Cancel this demo booking?") &&
                        (await update(
                          "Bookings",
                          db.Bookings.map((x) =>
                            x === r ? { ...r, status: "Cancelled" } : x,
                          ),
                        ))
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

export { Logout, Account, pages };

export function Welcome({ name }) {
  const { M } = useApp();
  return (
    <div className="welcome-pass stack">
      <h3>TripVista · Welcome aboard</h3>
      <h2>{name}</h2>
      <div className="stamp">Member</div>
      <p>Demo boarding pass · {plus(0)}</p>
      <Link to="/account/Account Settings" className="blue">
        Save your password recovery code
      </Link>
      <button className="primary" onClick={() => M(null)}>
        Start exploring
      </button>
    </div>
  );
}
