export const films = [
  14016,
  6837,
  47286,
  4692,
  100415,
  null,
  41161,
  12977,
  4642,
  null,
];
export const landscapes = {
  Goa: 51500,
  Manali: 14016,
  Kerala: 49337,
  Kashmir: 15919,
  Mumbai: 41161,
  Ladakh: 16130,
  Rajasthan: 6799,
  Jaipur: 6799,
  Dubai: 20211,
  Maldives: 4692,
  Switzerland: 4396,
  Andaman: 48090,
  Bali: 47286,
};
export const activities = [49337, 12977, 48090, 16119, 41161];
export const filmUrl = (id, ext = "mp4") => "/films/" + id + "." + ext;
export const previewOf = (p) =>
  [1, 2].includes(p.k)
    ? 4196
    : p.k === 7
      ? activities[p.i]
      : p.k === 3
        ? landscapes[p.to]
        : null;
