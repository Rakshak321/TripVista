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
import { api, backendEnabled, clearBackendTokens } from "../api";
import { rememberBackendSession } from "./backendAuth";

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
  const [savedCatalog, setSavedCatalog] = saved("catalog", publicCatalog);
  const [apiCatalog, setApiCatalog] = useState(seed);
  const catalog = backendEnabled ? apiCatalog : savedCatalog;
  const setCatalog = backendEnabled ? setApiCatalog : setSavedCatalog;
  const [guest, setGuest] = saved("guest", {}, sessionStorage);
  const [session, setSession] = useState(initial);
  const [adminTables, setAdminTables] = useState(null);
  const writes = useRef(Promise.resolve());
  const data = session?.data ?? guest;
  const user = session?.data.user;
  const remoteSession = !!(backendEnabled && session?.backend && !user?.demo);
  const db = { ...catalog, ...(remoteSession && user.admin ? adminTables || {} : {}) };
  for (const table of privateTables)
    db[table] =
      remoteSession && user.admin
        ? adminTables?.[table] ?? seed[table]
        : session?.data[table] ?? seed[table];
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
    if (remoteSession && user.admin) {
      return api
        .put("/admin/tables/" + encodeURIComponent(table) + "/", rows)
        .then(({ data: savedRows }) => {
          setAdminTables((current) => ({ ...current, [table]: savedRows }));
          if (!privateTables.includes(table))
            setCatalog((current) => ({ ...current, [table]: savedRows }));
          return true;
        })
        .catch((error) => {
          toast.error(
            error.response?.data?.detail || "Could not save this admin table.",
          );
          return false;
        });
    }

    if (remoteSession && table === "Bookings") {
      const previous = session.data.Bookings ?? [];
      const save = async () => {
        for (const row of rows) {
          const old = previous.find((item) => item.id === row.id);
          if (!old) await api.post("/bookings/", row);
          else if (old.status !== row.status)
            await api.patch("/bookings/" + encodeURIComponent(row.id) + "/", {
              status: row.status,
            });
        }
      };
      return save()
        .then(() => {
          setSession((current) =>
            current && {
              ...current,
              data: { ...current.data, Bookings: rows },
            },
          );
          return true;
        })
        .catch((error) => {
          toast.error(
            error.response?.data?.detail || "Could not save this booking.",
          );
          return false;
        });
    }

    if (privateTables.includes(table)) {
      if (user) change(table, rows);
    } else if (user?.admin) {
      setCatalog((old) => ({ ...old, [table]: rows }));
    }
    return Promise.resolve(true);
  }
  useEffect(() => {
    if (!session) return;
    if (remoteSession) {
      const persisted = Object.fromEntries(
        [
          "cart",
          "wish",
          "recent",
          "coupon",
          "prefs",
          "myReviews",
          "itinerary",
        ].map((key) => [key, session.data[key] ?? defaults[key]]),
      );
      writes.current = writes.current
        .then(() =>
          api.put("/account/state/", {
            ...persisted,
            user: session.data.user,
          }),
        )
        .catch((error) =>
          toast.error(
            error.response?.data?.detail || "Could not sync your account data.",
          ),
        );
      return;
    }
    // Serialise writes so a slow encryption cannot undo a later cart edit.
    writes.current = writes.current
      .then(() => saveProfile(session, session.data))
      .catch(() =>
        toast.error("Could not save your changes. Check browser storage."),
      );
  }, [session]);

  useEffect(() => {
    if (!remoteSession || !user?.admin) {
      setAdminTables(null);
      return;
    }
    let active = true;
    api
      .get("/admin/tables/")
      .then(({ data: tables }) => active && setAdminTables(tables))
      .catch((error) =>
        toast.error(
          error.response?.data?.detail || "Could not load admin records.",
        ),
      );
    return () => {
      active = false;
    };
  }, [session?.id, remoteSession, user?.admin]);

  function startSession(access, remember, pendingWish, fromCart, pendingBooking) {
    const merged = { ...access.data };
    if (guest.cart?.length) {
      merged.cart = mergeItems(merged.cart, guest.cart);
      merged.coupon = guest.coupon || "";
    }
    if (pendingBooking) merged.cart = mergeItems(merged.cart, [pendingBooking]);
    if (guest.recent?.length)
      merged.recent = [...guest.recent, ...(merged.recent || [])].slice(0, 5);
    if (guest.itinerary) merged.itinerary = guest.itinerary;
    if (pendingWish) {
      merged.wish = mergeItems(merged.wish, [pendingWish]);
      if (fromCart)
        merged.cart = merged.cart?.filter((p) => p.id !== pendingWish.id);
    }
    if (access.backend) rememberBackendSession(remember);
    else {
      clearBackendTokens();
      rememberSession(access, remember);
    }
    setGuest({});
    setSession({ ...access, data: merged });
  }
  function logout() {
    clearSession();
    clearBackendTokens();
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

  const getListings = useCallback(
    () =>
      remoteSession
        ? api.get("/properties/").then(({ data: rows }) => rows)
        : loadProperties(session),
    [remoteSession, session],
  );
  const createListing = useCallback(
    (listing) =>
      remoteSession
        ? api.post("/properties/", listing).then(({ data: row }) => row)
        : submitProperty(session, listing),
    [remoteSession, session],
  );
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
    submitProperty: createListing,
    loadProperties: getListings,
    submitContactQuery: (record) =>
      remoteSession
        ? api.post("/contact/", record).then(({ data: row }) => row)
        : Promise.resolve(update("Contact Queries", [
            ...(db["Contact Queries"] || []),
            record,
          ])),
  };
}
