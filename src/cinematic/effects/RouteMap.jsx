import React, { lazy, Suspense } from "react";
import { useApp } from "../../../model";
const Map = lazy(() => import("../../../Map"));
export default function RouteMap({ q }) {
  const { city } = useApp();
  return (
    <div className="stack">
      <h3>
        {q.from} → {q.to}
      </h3>
      <Suspense fallback={<div className="mini-earth" />}>
        <Map c={city(q.to)} origin={city(q.from)} drive={q.k === 6} />
      </Suspense>
      <small>
        Illustrative {q.k === 6 ? "drive" : "flight"} · Approximate city
        centres. Map tiles require a connection.
      </small>
    </div>
  );
}
