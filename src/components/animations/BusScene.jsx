import React from "react";
import GroundJourney from "./GroundJourney";
import { Birds } from "./AnimatedClouds";
export default function BusScene(props) {
  return (
    <>
      <Birds />
      <GroundJourney {...props} />
    </>
  );
}
