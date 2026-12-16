import { api, clearBackendTokens, moveBackendTokens, saveBackendTokens } from "../api";

function apiError(error) {
  const detail = error.response?.data?.detail;
  const message =
    typeof detail === "string"
      ? detail
      : detail && typeof detail === "object"
        ? Object.values(detail).flat().join(" ")
        : error.response?.data
          ? Object.values(error.response.data).flat().join(" ")
          : error.message;
  return new Error(message || "The backend request failed.");
}

async function sessionFromTokens(tokens) {
  const { access, refresh, recoveryCode } = tokens;
  saveBackendTokens({ access, refresh });
  try {
    const [profile, state, bookings] = await Promise.all([
      api.get("/auth/me/"),
      api.get("/account/state/"),
      api.get("/bookings/"),
    ]);
    const user = profile.data;
    return {
      id: user.id,
      backend: true,
      data: {
        user,
        ...state.data,
        Bookings: bookings.data,
        Users: [],
        "Contact Queries": [],
        Reports: [],
        Settings: [],
        recovery: recoveryCode,
      },
    };
  } catch (error) {
    clearBackendTokens();
    throw apiError(error);
  }
}

async function authenticate(path, payload) {
  try {
    const { data } = await api.post(path, payload);
    return sessionFromTokens(data);
  } catch (error) {
    throw apiError(error);
  }
}

export function registerBackend(fields) {
  return authenticate("/auth/register/", {
    name: fields.name,
    contact: fields.contact,
    phone: fields.phone,
    password: fields.password,
  });
}

export function loginBackend(contact, password) {
  return authenticate("/auth/login/", { contact, password });
}

export async function loginFirebaseBackend(idToken) {
  try {
    const { data } = await api.post(
      "/auth/firebase/",
      {},
      { headers: { Authorization: "Bearer " + idToken } },
    );
    return sessionFromTokens(data);
  } catch (error) {
    throw apiError(error);
  }
}

export async function resetBackendPassword(contact, code, password) {
  try {
    await api.post("/auth/password-reset/", { contact, code, password });
  } catch (error) {
    throw apiError(error);
  }
}

export async function restoreBackendSession() {
  if (!sessionStorage.getItem("tv.backend") && !localStorage.getItem("tv.backend"))
    return null;
  try {
    return await sessionFromTokens(
      JSON.parse(
        sessionStorage.getItem("tv.backend") ||
          localStorage.getItem("tv.backend"),
      ),
    );
  } catch (error) {
    throw apiError(error);
  }
}

export function rememberBackendSession(remember) {
  moveBackendTokens(remember);
}

export { clearBackendTokens };
