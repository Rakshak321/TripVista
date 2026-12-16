import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import { fresh, useApp } from "../../../model";
import { useMotionState } from "../../hooks/useHeroAnimation";
gsap.registerPlugin(ScrollTrigger);
const trips = [
  ["Follow the coastline", "Goa", 3, "Beach Holidays"],
  ["The high road", "Ladakh", 5],
  ["Through the mountains", "Manali", 4],
];
export function Chapter({ index }) {
  const [title, to, k, Theme] = trips[index],
    { search } = useApp();
  return (
    <section className="chapter">
      <div>
        <div className="overline">
          <i />
          {["Island holidays", "Road trips", "Rail journeys"][index]}
        </div>
        <h2>{title}</h2>
        <button onClick={() => search({ ...fresh(k, to), Theme })}>
          Explore {to}
          <ArrowRight size={17} />
        </button>
      </div>
    </section>
  );
}
export { default as Atlas } from "../globe/TravelAtlas";
export function useScrollCamera() {
  const ref = useRef(),
    { paused, lite } = useMotionState();
  useEffect(() => {
    if (paused || lite) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray(".zone-film").forEach((el) =>
        gsap.fromTo(
          el,
          { yPercent: -7, scale: 1.16 },
          {
            yPercent: 7,
            scrollTrigger: {
              trigger: el.parentNode,
              scrub: true,
              start: "top bottom",
              end: "bottom top",
            },
            ease: "none",
          },
        ),
      );
      gsap.utils.toArray(".railhead,.chapter>div:last-child").forEach((el) =>
        gsap.from(el, {
          y: 24,
          opacity: 0.78,
          scrollTrigger: {
            trigger: el,
            start: "top 98%",
            end: "top 75%",
            scrub: true,
          },
        }),
      );
      gsap.to(".sky .film", {
        yPercent: 10,
        scrollTrigger: {
          trigger: ".hero-stage",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    }, ref);
    return () => ctx.revert();
  }, [paused, lite]);
  return ref;
}
