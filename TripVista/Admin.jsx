import React, { useState } from "react";
import { Menu, Trash2 } from "lucide-react";
import { cats, plus, useApp } from "./model.jsx";
import { Select } from "./Controls.jsx";
const Charts = React.lazy(() => import("./Charts.jsx"));
function Admin() {
  let { db, update, M } = useApp(),
    [key, K] = useState("Dashboard"),
    [open, O] = useState(true),
    [term, T] = useState(""),
    [page, P] = useState(0),
    [reverse, R] = useState(false),
    [filter, F] = useState("All"),
    list = db[key] || [],
    records = list
      .filter(
        (x) =>
          JSON.stringify(x).toLowerCase().includes(term.toLowerCase()) &&
          (filter === "All" || x.status === filter),
      )
      .sort((a, b) => a.name.localeCompare(b.name) * (reverse ? -1 : 1)),
    book = db.Bookings;
  function edit(x) {
    let schema =
      x ||
      {
        Bookings: {
          name: "",
          id: crypto.randomUUID(),
          total: 0,
          start: plus(1),
          created: plus(0),
          status: "Pending",
          items: [],
        },
        Users: { name: "", id: "", created: plus(0) },
        Destinations: { name: "", code: "", lat: 0, lng: 0, img: 1 },
        Reviews: { name: "", text: "", rating: 5 },
        Blogs: { name: "", text: "" },
        Coupons: { name: "", value: "" },
      }[key] ||
      (cats.includes(key) ? { name: "", price: 1 } : { name: "", text: "" });
    M(
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          let item = { ...schema };
          for (let [f, v] of new FormData(e.target))
            item[f] = typeof schema[f] === "number" ? +v : v;
          const saved = await update(
            key,
            x ? list.map((y) => (y === x ? item : y)) : [item, ...list],
          );
          if (saved) M(null);
        }}
      >
        <h3>{key}</h3>
        {Object.entries(schema)
          .filter(([f, v]) => typeof v !== "object" && typeof v !== "boolean")
          .map(([f, v]) => (
            <label key={f}>
              {f}
              <input
                required
                name={f}
                defaultValue={v}
                type={typeof v === "number" ? "number" : "text"}
                min={f === "price" || f === "total" ? 0 : undefined}
              />
            </label>
          ))}
        <button className="primary">Save</button>
      </form>,
    );
  }
  function csv() {
    let cols = Object.keys(records[0] || {}),
      url = URL.createObjectURL(
        new Blob(
          [
            [
              cols,
              ...records.map((r) =>
                cols.map((c) =>
                  typeof r[c] === "object" ? JSON.stringify(r[c]) : r[c],
                ),
              ),
            ]
              .map((row) =>
                row
                  .map(
                    (v) =>
                      '"' +
                      String(v ?? "")
                        .replace(/^[=+@-]/, "'$&")
                        .replaceAll('"', '""') +
                      '"',
                  )
                  .join(","),
              )
              .join("\n"),
          ],
          { type: "text/csv" },
        ),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = key + ".csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <main className="wrap body">
      <button className="line" onClick={() => O(!open)}>
        <Menu />
        TripVista Admin
      </button>
      <div className={open ? "split" : ""}>
        {open && (
          <aside className="box stack">
            {["Dashboard", ...Object.keys(db)].map((k) => (
              <button
                key={k}
                className={k === key ? "blue" : ""}
                onClick={() => {
                  K(k);
                  P(0);
                  T("");
                  F("All");
                }}
              >
                {k}
              </button>
            ))}
          </aside>
        )}
        <section className="box stack">
          <h2>{key}</h2>
          {key === "Dashboard" ? (
            <>
              <div className="tiles">
                {Object.entries({
                  Users: db.Users.length,
                  Bookings: book.length,
                  Revenue:
                    "₹" +
                    book.reduce(
                      (a, b) => a + (b.status === "Confirmed" ? b.total : 0),
                      0,
                    ),
                  Destinations: db.Destinations.length,
                  Hotels: db.Hotels.length,
                  Packages: db[cats[3]].length,
                  Pending: book.filter((b) => b.status === "Pending").length,
                  Cancelled: book.filter((b) => b.status === "Cancelled")
                    .length,
                }).map(([k, v]) => (
                  <div className="tile" key={k}>
                    {k}
                    <h3>{v}</h3>
                  </div>
                ))}
              </div>
              <React.Suspense fallback="Loading charts…">
                <Charts db={db} cats={cats} />
              </React.Suspense>
            </>
          ) : (
            <>
              <div className="fares">
                <input
                  placeholder="Search records"
                  value={term}
                  onChange={(e) => {
                    T(e.target.value);
                    P(0);
                  }}
                />
                {key === "Bookings" && (
                  <Select
                    title="Status"
                    options={["All", "Confirmed", "Pending", "Cancelled"]}
                    value={filter}
                    set={(v) => {
                      F(v);
                      P(0);
                    }}
                  />
                )}
                <button onClick={() => R(!reverse)}>Sort ↕</button>
                <button className="primary" onClick={() => edit()}>
                  Create
                </button>
                <button onClick={csv}>Export CSV</button>
              </div>
              <table>
                <tbody>
                  {records.slice(page * 8, page * 8 + 8).map((x, i) => (
                    <tr key={i}>
                      <td>{x.name}</td>
                      <td>
                        {x.price || x.value || x.status || x.code || x.text}
                      </td>
                      <td>
                        <button className="blue" onClick={() => edit(x)}>
                          Edit
                        </button>
                      </td>
                      <td>
                        <button
                          onClick={() =>
                            confirm("Delete record?") &&
                            update(
                              key,
                              list.filter((y) => y !== x),
                            )
                          }
                        >
                          <Trash2 size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="line">
                <button disabled={!page} onClick={() => P(page - 1)}>
                  Previous
                </button>
                {page + 1}
                <button
                  disabled={records.length <= (page + 1) * 8}
                  onClick={() => P(page + 1)}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export { Admin };
