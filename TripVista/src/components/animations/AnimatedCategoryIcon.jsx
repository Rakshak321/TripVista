import React from "react";
import { icons } from "../../../model.jsx";
export default function AnimatedCategoryIcon({ index, active }) {
  const Icon = icons[index];
  return (
    <span
      key={String(active)}
      aria-hidden="true"
      className={"travel-icon icon-" + index}
    >
      <Icon size={31} strokeWidth={1.75} />
    </span>
  );
}
