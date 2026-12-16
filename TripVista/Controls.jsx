import React from "react";
import { Heart } from "lucide-react";
import { useApp } from "./model.jsx";
function Select({ title, options, value, set }) {
  return (
    <label>
      {title}
      <select value={value || options[0]} onChange={(e) => set(e.target.value)}>
        {options.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
function Counter({ q, change, fields }) {
  return fields.map((f) => (
    <div className="line" key={f}>
      {f}
      <div className="flex gap-3 items-center">
        <button
          className="circle"
          disabled={q[f] <= (["Children", "Infants"].includes(f) ? 0 : 1)}
          onClick={() => change(f, q[f] - 1)}
        >
          −
        </button>
        <span className="ticker" key={q[f]}>
          {q[f]}
        </span>
        <button
          className="circle"
          disabled={q[f] >= 9}
          onClick={() => change(f, q[f] + 1)}
        >
          +
        </button>
      </div>
    </div>
  ));
}
function Save({ p }) {
  let { wish, toggle } = useApp(),
    yes = wish.some((x) => x.id === p.id);
  return (
    <button
      aria-label="Wishlist"
      className="save circle"
      onClick={() => toggle(p)}
    >
      <Heart
        size={18}
        color={yes ? "crimson" : "#22324a"}
        fill={yes ? "crimson" : "none"}
      />
    </button>
  );
}

export { Select, Counter, Save };
