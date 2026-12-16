import React from "react";
import GroundJourney from "./GroundJourney";
import AnimatedClouds from "./AnimatedClouds";
export default function TrainScene(props) {
  return (
    <>
      <AnimatedClouds />
      <GroundJourney {...props} />
    </>
  );
}
