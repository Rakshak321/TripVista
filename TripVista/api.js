import axios from "axios";
const backendUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");
export const backendEnabled = !!backendUrl;
const tokenKey = "tv.backend";

function storedTokens() {
  const raw =
    sessionStorage.getItem(tokenKey) || localStorage.getItem(tokenKey);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveBackendTokens(tokens, remember = false) {
  const target = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;
  target.setItem(tokenKey, JSON.stringify(tokens));
  other.removeItem(tokenKey);
}

export function moveBackendTokens(remember) {
  const tokens = storedTokens();
  if (tokens) saveBackendTokens(tokens, remember);
}

export function clearBackendTokens() {
  sessionStorage.removeItem(tokenKey);
  localStorage.removeItem(tokenKey);
}

export const api = axios.create({
  timeout: 10000,
  ...(backendUrl ? { baseURL: backendUrl } : {}),
});

api.interceptors.request.use((config) => {
  if (
    backendEnabled &&
    !config.url?.startsWith("http") &&
    !config.headers.Authorization
  ) {
    const tokens = storedTokens();
    if (tokens?.access)
      config.headers.Authorization = "Bearer " + tokens.access;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    if (
      !backendEnabled ||
      error.response?.status !== 401 ||
      !request ||
      request.url?.startsWith("http") ||
      request._retry ||
      request.url?.includes("/auth/login/") ||
      request.url?.includes("/auth/register/") ||
      request.url?.includes("/auth/firebase/") ||
      request.url?.includes("/auth/token/refresh/")
    )
      throw error;

    const tokens = storedTokens();
    if (!tokens?.refresh) {
      clearBackendTokens();
      throw error;
    }

    request._retry = true;
    try {
      const { data } = await axios.post(
        backendUrl + "/auth/token/refresh/",
        { refresh: tokens.refresh },
        { timeout: 10000 },
      );
      saveBackendTokens(
        { access: data.access, refresh: data.refresh || tokens.refresh },
        !!localStorage.getItem(tokenKey),
      );
      request.headers.Authorization = "Bearer " + data.access;
      return api(request);
    } catch (refreshError) {
      clearBackendTokens();
      throw refreshError;
    }
  },
);

// Use the Django catalogue when configured; preserve the optional legacy feed.
export async function loadCatalog(seed) {
  const endpoint = backendEnabled
    ? "/catalog/"
    : import.meta.env.VITE_CATALOG_URL;
  if (!endpoint) return seed;
  const { data } = await api.get(endpoint);
  const result = { ...seed };
  for (const k of [
    "Flights",
    "Hotels",
    "Villas & Homestays",
    "Holiday Packages",
    "Trains",
    "Buses",
    "Cabs",
    "Tours & Activities",
  ]) {
    const rows = data[k]?.results ?? data[k];
    if (
      Array.isArray(rows) &&
      rows.length &&
      rows.every(
        (x) =>
          typeof x.name === "string" &&
          Number.isFinite(+x.price) &&
          +x.price > 0,
      )
    )
      result[k] = rows;
  }
  return result;
}
