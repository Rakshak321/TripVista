import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  XAxis,
  YAxis,
  Bar,
  Tooltip,
} from "recharts";
export default function Charts({ db, cats }) {
  let items = db.Bookings.flatMap((b) => b.items);
  function group(list, key, value = () => 1) {
    let result = {};
    for (let x of list) {
      let k = key(x);
      result[k] = (result[k] || 0) + value(x);
    }
    return Object.entries(result).map(([name, value]) => ({ name, value }));
  }
  let month = (b) => b.created?.slice(0, 7) || "Initial";
  return Object.entries({
    "Monthly revenue": group(
      db.Bookings.filter((x) => x.status === "Confirmed"),
      month,
      (b) => +b.total,
    ),
    "Monthly bookings": group(db.Bookings, month),
    "Popular destinations": group(items, (x) => x.to),
    "Booking categories": group(items, (x) => cats[x.k]),
    "User growth": group(db.Users, month),
  }).map(([key, data]) => (
    <div key={key}>
      <h3>{key}</h3>
      {!data.length ? (
        "No data yet"
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={data}>
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="value" fill="#008cff" maxBarSize={50} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  ));
}
