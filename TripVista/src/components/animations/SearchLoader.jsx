import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Luggage } from "lucide-react";
import { icons } from "../../../model.jsx";
import Jet from "../../assets/vehicles/Jet";
import { Paint, Bus, Taxi, Coach } from "../../assets/vehicles/RoadFleet";
import useReducedMotion from "../../hooks/useReducedMotion";
// A continuation in the results margin lets routing and interaction start immediately.
export default function SearchLoader({ k }) {
  const [running, run] = useState(true),
    reduced = useReducedMotion();
  useEffect(() => {
    const t = setTimeout(() => run(false), 850);
    return () => clearTimeout(t);
  }, []);
  if (!running || reduced || localStorage.getItem("tv.pause") === "yes")
    return null;
  const Icon = k === 3 ? Luggage : icons[k],
    land = k >= 4 && k <= 6;
  return (
    <div className="search-loader" aria-hidden="true">
      {land && <Paint />}
      <motion.div
        className={"depart depart-" + k}
        initial={{ x: "-5vw", y: k ? 0 : 6 }}
        animate={{
          x: "110vw",
          y: k ? 0 : [6, 2, -14],
          rotate: k ? 0 : [0, -3, -18],
        }}
        transition={{ duration: 0.8, ease: [0.45, 0, 0.8, 0.5] }}
      >
        {k === 0 ? (
          <Jet />
        ) : k === 4 ? (
          <>
            <Coach last />
            <Coach />
            <Coach first />
          </>
        ) : k === 5 ? (
          <Bus />
        ) : k === 6 ? (
          <Taxi />
        ) : (
          <Icon size={20} />
        )}
      </motion.div>
    </div>
  );
}
