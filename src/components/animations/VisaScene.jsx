import React from "react";
import Jet from "../../assets/vehicles/Jet";
import { Globe2, Plane } from "lucide-react";
export default function VisaScene() {
  return (
    <>
      <div className="far-jet">
        <Jet />
      </div>
      <div className="passport">
        <div className="boarding">
          <Plane size={14} />
          TRIPVISTA
          <i />
        </div>
        <div className="paper">
          <b>VISA</b>
          <i>ARRIVAL</i>
        </div>
        <div className="cover">
          <Globe2 size={24} />
          PASSPORT
        </div>
      </div>
    </>
  );
}
