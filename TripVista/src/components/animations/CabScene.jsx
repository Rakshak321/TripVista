import React from "react";
import GroundJourney from "./GroundJourney";
import { MapPin } from "lucide-react";
export default function CabScene(props) {
  return (
    <>
      <div className="night-lights" />
      <div className="cab-route">
        <MapPin />
        <svg viewBox="0 0 180 30">
          <path
            d="M0 23 Q30 -5 86 15 T180 15"
            fill="none"
            stroke="#61edff"
            strokeWidth="2"
            strokeDasharray="6 3"
          />
        </svg>
        <MapPin />
      </div>
      <GroundJourney {...props} />
    </>
  );
}
