import axios from "axios";
export const api = axios.create({ timeout: 5500 });
// Optional Django REST Framework catalogue endpoint. Leave unset for local data.
export async function loadCatalog(seed) {
  const endpoint = import.meta.env.VITE_CATALOG_URL;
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
