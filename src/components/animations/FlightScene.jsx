import React from "react";
import AnimatedClouds, { Birds } from "./AnimatedClouds";
import Jet from "../../assets/vehicles/Jet";
import useHeroAnimation from "../../hooks/useHeroAnimation";
import gsap from "gsap";
export default function FlightScene({ hero }) {
  const ref = useHeroAnimation((node) => {
    const tl = gsap.timeline({ repeat: -1 });
    tl.fromTo(
      node,
      { x: "-18vw" },
      { x: "120vw", duration: hero.duration, ease: "none" },
      0,
    )
      .fromTo(
        node,
        { y: 19, rotation: -8 },
        {
          y: -11,
          rotation: -1,
          duration: hero.duration * 0.42,
          ease: "sine.out",
        },
        0,
      )
      .to(
        node,
        {
          y: 14,
          rotation: 4,
          duration: hero.duration * 0.36,
          ease: "sine.inOut",
        },
        hero.duration * 0.42,
      )
      .to(
        node,
        {
          y: 1,
          rotation: -9,
          duration: hero.duration * 0.22,
          ease: "sine.inOut",
        },
        hero.duration * 0.78,
      );
    tl.time(2.6);
    return tl;
  });
  return (
    <>
      <AnimatedClouds />

      <div className="air-lane">
        <div className="jet" ref={ref} data-vehicle="flight">
          <i />
          <Jet />
        </div>
      </div>
    </>
  );
}
