import {
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import toast from "react-hot-toast";
import { cats, plus, readSaved, saved, seed } from "../model.jsx";
import {
  clearSession,
  discardDemo,
  loadProperties,
  rememberSession,
  saveProfile,
  submitProperty,
} from "./accountStore";

// Older installations kept everything in tv.db. Only import public catalogue
// fields. A legacy profile didn't have credentials to prove its ownership.
export function publicCatalog() {
  const legacy = readSaved("db") ?? {};
  const catalog = { ...seed };
  for (const key of [...cats.slice(0, 8), "Destinations", "Coupons", "Blogs"]) {
    if (Array.isArray(legacy[key])) catalog[key] = legacy[key];
  }
  if (Array.isArray(legacy.Reviews))
    catalog.Reviews = legacy.Reviews.filter((review) => !review.owner);
  return catalog;
}

const privateTables = [
  "Bookings",
  "Users",
  "Contact Queries",
  "Reports",
  "Settings",
];
const mergeItems = (current = [], added = []) => [
  ...added,
  ...current.filter((item) => !added.some((x) => x.id === item.id)),
];

export function useTravelData(initial, onLogout) {
  const [catalog, setCatalog] = saved("catalog", publicCatalog);
  const [guest, setGuest] = saved("guest", {}, sessionStorage);
  const [session, setSession] = useState(initial);
  const writes = useRef(Promise.resolve());
  const data = session?.data ?? guest;
  const user = session?.data.user;
  const db = { ...catalog };
  for (const table of privateTables)
    db[table] = session?.data[table] ?? seed[table];
  const defaults = {
    ...db,
    cart: [],
    wish: [],
    recent: [],
    coupon: "",
    prefs: true,
    myReviews: [],
    itinerary: { origin: "Delhi", date: plus(7), stops: [] },
  };
  const value = (field) => data[field] ?? defaults[field];

  function change(field, next) {
    const apply = (old) => ({
      ...old,
      [field]:
        typeof next === "function" ? next(old[field] ?? defaults[field]) : next,
    });
    if (session)
      setSession(
        (current) => current && { ...current, data: apply(current.data) },
      );
    else setGuest(apply);
  }
  function update(table, rows) {
    if (privateTables.includes(table)) {
      if (user) change(table, rows);
    } else if (user?.admin) {
      setCatalog((old) => ({ ...old, [table]: rows }));
    }
  }
  useEffect(() => {
    if (!session) return;
    // Serialise writes so a slow encryption cannot undo a later cart edit.
    writes.current = writes.current
      .then(() => saveProfile(session, session.data))
      .catch(() =>
        toast.error("Could not save your changes. Check browser storage."),
      );
  }, [session]);

  function startSession(access, remember, pendingWish, fromCart) {
    const merged = { ...access.data };
    if (guest.cart?.length) {
      merged.cart = mergeItems(merged.cart, guest.cart);
      merged.coupon = guest.coupon || "";
    }
    if (guest.recent?.length)
      merged.recent = [...guest.recent, ...(merged.recent || [])].slice(0, 5);
    if (guest.itinerary) merged.itinerary = guest.itinerary;
    if (pendingWish) {
      merged.wish = mergeItems(merged.wish, [pendingWish]);
      if (fromCart)
        merged.cart = merged.cart?.filter((p) => p.id !== pendingWish.id);
    }
    rememberSession(access, remember);
    // Commit auth state with the router's transition to the requested page.
    startTransition(() => {
      setGuest({});
      setSession({ ...access, data: merged });
    });
  }
  function logout() {
    clearSession();
    localStorage.setItem("tv.signout", session.id + ":" + crypto.randomUUID());
    startTransition(() => {
      setSession(null);
      onLogout();
    });
    if (user.demo) writes.current.then(() => discardDemo(session));
  }
  useEffect(() => {
    if (!session) return;
    function handleSignout(event) {
      if (
        event.key === null ||
        (event.key === "tv.signout" &&
          event.newValue?.startsWith(session.id + ":"))
      ) {
        sessionStorage.removeItem("tv.access");
        startTransition(() => {
          setSession(null);
          onLogout();
        });
      }
    }
    window.addEventListener("storage", handleSignout);
    return () => window.removeEventListener("storage", handleSignout);
  }, [session, onLogout]);

  const getListings = useCallback(() => loadProperties(session), [session]);
  return {
    user,
    db,
    update,
    startSession,
    logout,
    editProfile: (profile) => change("user", profile),
    recovery: session?.data.recovery,
    prefs: value("prefs"),
    setPrefs: (next) => change("prefs", next),
    myReviews: value("myReviews"),
    setReviews: (next) => change("myReviews", next),
    cart: value("cart"),
    C: (next) => change("cart", next),
    wish: value("wish"),
    W: (next) => change("wish", next),
    recent: value("recent"),
    R: (next) => change("recent", next),
    coupon: value("coupon"),
    K: (next) => change("coupon", next),
    itinerary: value("itinerary"),
    setItinerary: (next) => change("itinerary", next),
    submitProperty: (listing) => submitProperty(session, listing),
    loadProperties: getListings,
  };
}
