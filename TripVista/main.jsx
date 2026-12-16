import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Routes,
  Route,
  Link,
  Navigate,
  Outlet,
  useNavigate,
  useLocation,
  useParams,
} from "react-router-dom";
import {
  Plane,
  Heart,
  ShoppingCart,
  Building2,
  BriefcaseBusiness,
  ChevronDown,
  UserRound,
  Menu,
  X,
  Home,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import "swiper/css";
import "react-datepicker/dist/react-datepicker.css";
import { api, loadCatalog } from "./api";
import { backendEnabled } from "./api";
import data from "./data.json";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "./style.css";
import "./src/styles/heroAnimations.css";
import {
  cats,
  plus,
  fresh,
  readSearch,
  seed,
  AuthContext,
  useApp,
  saved,
  rates,
} from "./model.jsx";
import { Select } from "./Controls.jsx";
import { Landing } from "./HomePage.jsx";
import { Results, Detail } from "./Listings.jsx";
import { Basket, Checkout, Receipt } from "./Booking.jsx";
import { Auth } from "./Auth.jsx";
import { Logout, Account, pages, Welcome } from "./Profile.jsx";
import { Admin } from "./Admin.jsx";
import { MotionConfig } from "framer-motion";
import { MotionState, useMotionState } from "./src/hooks/useHeroAnimation";
import useCinematicScene from "./src/hooks/useCinematicScene";
import { Preferences } from "./src/cinematic/audio/SoundToggle";
import EarthIntro from "./src/cinematic/intro/EarthIntro";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/playfair-display/latin-600-italic.css";
import "./src/styles/cinema.css";
import { fly, Suitcase } from "./src/cinematic/effects/TicketReveal";
import { Ending, Detour } from "./src/cinematic/environments/Ending";
import "./src/styles/interactions.css";
import Explore from "./src/cinematic/environments/Explore";
import "./src/styles/journey.css";
import { PageScenery, useDaylight } from "./src/cinematic/environments/Horizon";
import { PlanButton } from "./src/cinematic/effects/TripPlanner";
import "./src/styles/vista.css";
import "./src/styles/forms.css";
import { restoreSession } from "./src/accountStore";
import { useTravelData } from "./src/useTravelData";
import { restoreBackendSession } from "./src/backendAuth";
import { restoreGoogleRedirect } from "./src/firebaseAuth";
const ListProperty = React.lazy(() =>
  import("./Property.jsx").then(({ ListProperty }) => ({
    default: ListProperty,
  })),
);

function SearchPage() {
  const { q, db } = useApp();
  const { index } = useParams();
  if (!q) return <Detour />;
  if (index === undefined) return <Results />;
  if (!/^\d+$/.test(index) || !db[cats[q.k]]?.[+index]) return <Detour />;
  return <Detail />;
}

function RequireLogin() {
  const { user, loc } = useApp();
  if (user)
    return (
      <React.Suspense
        fallback={
          <main className="body wrap" role="status">
            Loading…
          </main>
        }
      >
        <Outlet />
      </React.Suspense>
    );
  return (
    <Navigate
      to="/login"
      replace
      state={{ from: loc.pathname + loc.search + loc.hash }}
    />
  );
}

function App({ initialSession, initialGoogleRedirect }) {
  const daylight = useDaylight();
  const cinematic = useCinematicScene();
  const [intro, show] = useState(() =>
    cinematic.off || location.hash.length > 2 ? null : "full",
  );
  const [googleRedirect, setGoogleRedirect] = useState(initialGoogleRedirect);
  let [currency, cur] = saved("currency", "INR"),
    [fx, F] = useState(rates),
    [updated, D] = useState("Offline sample rates"),
    [modal, M] = useState(null),
    [lang, L] = saved("language", "English"),
    nav = useNavigate(),
    loc = useLocation();
  const travel = useTravelData(initialSession, () => {
    M(null);
    nav("/", { replace: true });
  });
  const { user, db, cart, C, wish, W, recent, R, startSession } = travel;
  useEffect(() => {
    api
      .get("https://open.er-api.com/v6/latest/INR")
      .then(({ data: d }) => {
        if (d.rates) {
          F(d.rates);
          D(d.time_last_update_utc);
        }
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    M(null);
    cinematic.setScene(q?.k ?? 0);
    window.scrollTo({ top: 0, behavior: "instant" });
    if (user && loc.state?.welcome) M(<Welcome name={user.name} />);
  }, [loc]);
  useEffect(() => {
    if (!googleRedirect) return;
    const state = {
      ...(googleRedirect.returnTo ? { from: googleRedirect.returnTo } : {}),
      ...(googleRedirect.wish ? { wish: googleRedirect.wish } : {}),
      ...(googleRedirect.pendingBooking
        ? { pendingBooking: googleRedirect.pendingBooking }
        : {}),
    };
    nav("/login", {
      replace: true,
      state: Object.keys(state).length ? state : null,
    });
  }, [googleRedirect, nav]);
  let city = (n) =>
      db.Destinations.find((x) => x.name === n) || {
        name: n,
        img: 1,
        lat: 20,
        lng: 78,
      },
    money = (n) =>
      new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      }).format(n * fx[currency]),
    go = (path, q) =>
      nav("/" + path + "?q=" + encodeURIComponent(JSON.stringify(q))),
    search = (q) => {
      R(
        [
          q,
          ...recent.filter((r) => JSON.stringify(r) !== JSON.stringify(q)),
        ].slice(0, 5),
      );
      go("results", q);
    },
    login = (access, remember = false, welcome = false) => {
      const next = loc.state?.from;
      const returning = typeof next === "string" && /^\/(?![\/\\])/.test(next);
      startSession(
        access,
        remember,
        loc.state?.wish,
        next === "/cart",
        loc.state?.pendingBooking,
      );
      M(null);
      const profile = access.data.user;
      if (
        ["/login", "/signup", "/forgot"].includes(loc.pathname) ||
        profile.admin
      )
        nav(returning ? next : profile.admin ? "/admin" : "/", {
          replace: true,
          state: welcome && !returning ? { welcome: true } : null,
        });
      else if (welcome) M(<Welcome name={profile.name} />);
      if (loc.state?.wish) toast.success("Saved to wishlist");
    },
    toggle = (p) => {
      if (!user) {
        nav("/login", {
          state: { from: loc.pathname + loc.search + loc.hash, wish: p },
        });
        return;
      }
      W(
        wish.some((x) => x.id === p.id)
          ? wish.filter((x) => x.id !== p.id)
          : [p, ...wish],
      );
    },
    add = (p, buy = false, edit) => {
      if (p.start < plus(0)) return toast.error("Choose a future date");
      if (buy && !user) {
        toast("Please log in first to continue booking.");
        nav("/login", {
          state: { from: "/checkout", pendingBooking: p },
        });
        return;
      }
      C([...cart.filter((x) => x.id !== p.id && x.id !== edit), p]);
      fly(p);
      if (buy) {
        toast.success("Cart updated");
        nav("/checkout");
        return;
      }
      toast.success("Cart updated");
    };
  const q =
    loc.pathname === "/results" || loc.pathname.startsWith("/details/")
      ? readSearch(loc.search)
      : fresh();
  return (
    <MotionState.Provider
      value={{
        ...cinematic,
        ...daylight,
        introVisible: !!intro,
        replay: () => {
          M(null);
          if (cinematic.freeze) cinematic.toggleMotion();
          show("full");
        },
      }}
    >
      <MotionConfig reducedMotion={cinematic.off ? "always" : "user"}>
        <AuthContext.Provider
          value={{
            ...travel,
            login,
            toggle,
            add,
            modal,
            M,
            nav,
            loc,
            go,
            search,
            q,
            city,
            money,
            currency,
            cur,
            fx,
            updated,
            lang,
            L,
            googleRedirect,
            setGoogleRedirect,
          }}
        >
          {intro && !cinematic.off && (
            <EarthIntro full={intro === "full"} close={() => show(null)} />
          )}
          <PageScenery />
          <Header />
          <Routes key={loc.key}>
            <Route path="/" element={<Landing />} />
            <Route path="/explore/:name" element={<Explore />} />
            <Route path="/results" element={<SearchPage />} />
            <Route path="/details/:index" element={<SearchPage />} />
            <Route path="/cart" element={<Basket />} />
            <Route element={<RequireLogin />}>
              <Route path="/wishlist" element={<Basket wishlist />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/receipt/:id" element={<Receipt />} />
              <Route path="/list-property" element={<ListProperty />} />
              <Route path="/contact" element={<Query />} />
              <Route
                path="/admin"
                element={
                  user?.admin ? (
                    <Admin />
                  ) : (
                    <main className="body wrap">
                      <h2>Administrator access required</h2>
                      <Link to="/account">Go to your account</Link>
                    </main>
                  )
                }
              />
              <Route
                path="/account/Wishlist"
                element={<Navigate to="/wishlist" replace />}
              />
              <Route path="/account/:page?" element={<Account />} />
            </Route>
            {["login", "signup", "forgot"].map((x) => (
              <Route
                key={x}
                path={"/" + x}
                element={
                  user ? (
                    <Account />
                  ) : (
                    <main>
                      <Auth initial={x} />
                    </main>
                  )
                }
              />
            ))}
            <Route path="*" element={<Detour />} />
          </Routes>
          <Footer />
          <PlanButton />
          {modal && <Dialog>{modal}</Dialog>}
          <Toaster />
        </AuthContext.Provider>
      </MotionConfig>
    </MotionState.Provider>
  );
}
function Dialog({ children }) {
  let ref = useRef(),
    { M } = useApp();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={() => M(null)}
      onClick={(e) => e.target === ref.current && M(null)}
    >
      <div className="box relative">
        <button className="close" onClick={() => M(null)} aria-label="Close">
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
function Header() {
  let { user, cart, wish, M, currency, cur, lang, L, loc } = useApp(),
    [open, O] = useState(false),
    [scroll, T] = useState(false);
  useEffect(() => {
    let f = () => T(window.scrollY > 25);
    window.addEventListener("scroll", f);
    return () => window.removeEventListener("scroll", f);
  }, []);
  useEffect(() => O(false), [loc]);
  let profile = () =>
    user
      ? M(
          <div className="stack">
            {user.admin && <Link to="/admin">Admin dashboard</Link>}
            {pages.map((p) => (
              <Link key={p} to={"/account/" + p}>
                {p}
              </Link>
            ))}
            <Logout />
          </div>,
        )
      : ["/login", "/signup", "/forgot"].includes(loc.pathname)
        ? document.querySelector("main .auth input")?.focus()
        : M(<Auth />);
  return (
    <>
      <header className={scroll || loc.pathname !== "/" ? "solid" : ""}>
        <div className="wrap flex items-center gap-5">
          <button
            aria-label="Menu"
            aria-expanded={open}
            className="mobile"
            onClick={() => O(!open)}
          >
            <Menu />
          </button>
          <Link className="logo" to="/">
            <svg
              className="brand"
              width="44"
              height="40"
              viewBox="0 0 46 42"
              aria-hidden="true"
            >
              <path d="M1 31 17 6l8 13-5 3-3-6-8 15z" fill="#60e2ff" />
              <path d="M13 31 30 5l15 26h-8l-8-15-9 15z" fill="white" />
              <path fill="#5be0ff" d="M3 37Q19 24 40 21l4-5 1 8Q23 25 3 37" />
            </svg>
            Trip<i>Vista</i>
          </Link>
          <nav className={open ? "open" : ""}>
            <Link to="/list-property">
              <Building2 />
              List Your Property
            </Link>
            <Link to="/account/My Trips">
              <BriefcaseBusiness />
              My Trips
            </Link>
            <Link to="/wishlist">
              <Heart key={wish.length} />
              Wishlist{wish.length > 0 && " " + wish.length}
            </Link>
          </nav>
          <Link to="/cart" aria-label="Cart" className="cart">
            <ShoppingCart />
            <Suitcase />
            <span>Cart</span>
            {cart.length > 0 && <b key={cart.length}>{cart.length}</b>}
          </Link>
          <button
            className="locale"
            onClick={() =>
              M(
                <>
                  <Preferences />
                  <h3>Regional settings</h3>
                  <Select
                    title="Language"
                    options={["English", "हिन्दी"]}
                    value={lang}
                    set={L}
                  />
                  <Select
                    title="Currency"
                    options={Object.keys(rates)}
                    value={currency}
                    set={cur}
                  />
                </>,
              )
            }
          >
            <span className="tricolour" aria-hidden="true" />
            {lang === "English" ? "ENG" : "हिं"} · {currency}
            <ChevronDown size={15} />
          </button>
          <button
            aria-label={user?.name || "Login / Create Account"}
            className="primary login"
            onClick={profile}
          >
            <UserRound size={18} />
            <span>{user?.name || "Login / Sign up"}</span>
            {user && <ChevronDown />}
          </button>
        </div>
      </header>
      <div className="bottom mobile">
        <Link to="/">
          <Home />
          Home
        </Link>
        <Link to="/account/My Trips">
          <BriefcaseBusiness />
          Trips
        </Link>
        <PlanButton mobile />
        <Link to="/wishlist">
          <Heart />
          Wishlist
        </Link>
        <button onClick={profile}>
          <UserRound />
          Profile
        </button>
      </div>
    </>
  );
}
function Query() {
  let { submitContactQuery, nav } = useApp();
  return (
    <form
      className="box auth stack"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await submitContactQuery({
            name: e.target.titleField.value,
            text: e.target.details.value,
          });
          nav("/");
          toast.success("Support request saved");
        } catch {
          toast.error("Could not save your support request. Try again.");
        }
      }}
    >
      <h3>Contact support</h3>
      <label>
        Subject
        <input required name="titleField" />
      </label>
      <label>
        How can we help?
        <textarea required name="details" />
      </label>
      <button className="primary">Submit demo request</button>
    </form>
  );
}
function Footer() {
  let { M, search } = useApp();
  return (
    <footer>
      <Ending />
      <div className="wrap tiles">
        <div>
          <h3>TripVista</h3>Travel booking simulator · ©{" "}
          {new Date().getFullYear()}
          <p>No live reservations or payments.</p>
          <button className="back-up" onClick={() => window.scrollTo(0, 0)}>
            Back to top <Plane size={18} />
          </button>
        </div>
        <div className="stack">
          <b>Popular destinations</b>
          {data.cities.slice(0, 5).map((x) => (
            <button key={x} onClick={() => search(fresh(3, x.split(" ")[0]))}>
              {x.split(" ")[0]}
            </button>
          ))}
        </div>
        <div className="stack">
          <b>Booking services</b>
          {cats.slice(0, 8).map((c, i) => (
            <button key={c} onClick={() => search(fresh(i))}>
              {c}
            </button>
          ))}
        </div>
        <div className="stack">
          <Link to="/contact">Contact support</Link>
          {import.meta.env.MODE === "package" &&
            location.protocol !== "file:" && (
              <>
                <a href="/TripVista.html" download>
                  Download offline website
                </a>
                <a href="/TripVista.zip" download>
                  Download React source
                </a>
              </>
            )}
          {Object.entries({
            "About TripVista":
              "Explore travel across India with simulated inventory.",
            Privacy:
              "Demo records are stored in this browser. Clear site data to erase them. Rates, maps and weather use external services.",
            Terms: "All inventory and transactions are fictional.",
            Cancellation: "Cancel upcoming reservations in My Trips.",
            Refunds: "Refunds are simulated. No real funds move.",
            FAQs: "How do I book? Choose a trip, add it to your cart and sign in with Demo Login.",
          }).map(([k, v]) => (
            <button
              key={k}
              onClick={() =>
                M(
                  <>
                    <h3>{k}</h3>
                    {v}
                  </>,
                )
              }
            >
              {k}
            </button>
          ))}
        </div>
      </div>
    </footer>
  );
}
loadCatalog(seed)
  .catch(() => {
    toast.error("Using offline catalogue");
    return seed;
  })
  .then(async (catalog) => {
    Object.assign(seed, catalog);
    const initialSession = backendEnabled
      ? await restoreBackendSession().catch((error) => {
          toast.error(error.message);
          return null;
        })
      : await restoreSession();
    const initialGoogleRedirect = await restoreGoogleRedirect().catch((error) => {
      toast.error(error.message);
      return null;
    });
    createRoot(document.getElementById("root")).render(
      <HashRouter>
        <App
          initialSession={initialSession}
          initialGoogleRedirect={initialGoogleRedirect}
        />
      </HashRouter>,
    );
  });
