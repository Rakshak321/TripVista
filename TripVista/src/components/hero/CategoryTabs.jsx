import React from "react";
import { motion } from "framer-motion";
import { cats } from "../../../model.jsx";
import { timing } from "../../data/heroConfig";
import AnimatedCategoryIcon from "../animations/AnimatedCategoryIcon";
import { useMotionState } from "../../hooks/useHeroAnimation";
export default function CategoryTabs({ k, select }) {
  const { off } = useMotionState();
  return (
    <motion.div layoutScroll className="categories">
      {cats.map((c, i) => (
        <button
          key={c}
          title={c}
          aria-label={c}
          aria-pressed={k === i}
          className={k === i ? "active" : ""}
          onClick={(e) => {
            select(i);
            const node = e.currentTarget,
              bar = node.parentElement;
            if (bar.scrollWidth > bar.clientWidth)
              bar.scrollTo({
                left:
                  node.offsetLeft - (bar.clientWidth - node.offsetWidth) / 2,
                behavior: off ? "instant" : "smooth",
              });
          }}
        >
          <AnimatedCategoryIcon index={i} active={k === i} />
          {
            [
              "Flights",
              "Hotels",
              "Villas",
              "Holidays",
              "Trains",
              "Buses",
              "Cabs",
              "Activities",
              "Visa",
              "Currency",
            ][i]
          }
          {k === i && (
            <motion.b
              transition={{
                duration: off ? 0 : timing.line,
                ease: "easeInOut",
              }}
              layoutId="tab"
            />
          )}
        </button>
      ))}
    </motion.div>
  );
}
