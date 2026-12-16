import React, { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Paint, Bus, Taxi, Coach } from "../../assets/vehicles/RoadFleet";
import useHeroAnimation from "../../hooks/useHeroAnimation";
function Stop() {
  return (
    <g fill="#132b43">
      <path d="M0 0H50L46-6H6ZM5 0H7V30H5ZM42 0H44V30H42ZM14 21H35V23H14Z" />
      <rect x="8" width="33" height="18" fill="#a2d7fd" opacity=".5" />
      <path d="M57 30V5" stroke="#243b53" strokeWidth="2" />
      <rect x="51" width="12" height="11" fill="#007fe8" />
      <text x="52" y="7" fill="#fff" fontSize="5">
        BUS
      </text>
    </g>
  );
}
export default function GroundJourney({ hero }) {
  const rail = hero.index === 4,
    cab = hero.index === 6;
  const [width, setWidth] = useState(
    () => document.documentElement.clientWidth,
  );
  const parent = useRef();
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(parent.current);
    return () => ro.disconnect();
  }, []);
  const mobile = width <= 650,
    scale = mobile ? 0.46 : Math.min(1.08, width / 1100),
    len = (rail ? 156 : cab ? 110 : 160) * scale,
    height = (rail ? 40 : cab ? 39 : 46) * scale,
    units = rail ? 5 : 1;
  const y = (x) =>
    (mobile ? 120 : 153) +
    (mobile ? 52 : 75) *
      Math.sin(Math.PI * Math.max(0, Math.min(1, x / width))) ** 2;
  const angle = (x) => (Math.atan2(y(x + 1) - y(x - 1), 2) * 180) / Math.PI;
  const d = Array.from(
    { length: 101 },
    (_, i) => (i ? "L" : "M") + (width * i) / 100 + " " + y((width * i) / 100),
  ).join(" ");
  const ref = useHeroAnimation(
    (group) => {
      const items = [...group.children].map((el) => ({
        el,
        wheels: [...el.querySelectorAll("[data-wheel]")],
      }));
      const pos = { x: -len };
      const tl = gsap.timeline({ repeat: -1 });
      tl.to(pos, {
        x: width + units * len,
        duration: hero.duration,
        ease: "none",
        onUpdate() {
          items.forEach(({ el, wheels }, i) => {
            const x = pos.x - i * (len - 2 * scale);
            el.style.transform =
              "translate3d(" +
              (x - len / 2) +
              "px," +
              (y(x) - height) +
              "px,0) rotate(" +
              angle(x) +
              "deg)";
            const degrees =
              ((pos.x / (scale * (rail ? 4 : cab ? 7 : 6))) * 180) / Math.PI;
            for (const wheel of wheels)
              wheel.style.transform = "rotate(" + degrees + "deg)";
          });
        },
      });
      tl.time(
        (hero.duration * (len + width * 0.069)) / (width + (units + 1) * len),
      );
      return tl;
    },
    [width],
  );
  return (
    <div ref={parent} className="ground">
      <Paint />
      <svg className="corridor" width="100%" height="100%">
        <path
          d={d}
          fill="none"
          stroke="#13293f"
          strokeWidth={rail ? 8 : 18}
          transform={rail ? "translate(0 4)" : "translate(0 8)"}
        />
        <path
          d={d}
          fill="none"
          stroke={rail ? "#9eaebe" : "#546473"}
          strokeWidth={rail ? 2 : 13}
          transform={rail ? "" : "translate(0 6)"}
        />
        <path
          className="road-dashes"
          d={d}
          transform="translate(0 6)"
          stroke={rail ? "#597988" : "#fffbda"}
          strokeWidth={rail ? 4 : 1.5}
          strokeDasharray={rail ? "3 6" : "24 26"}
          fill="none"
        />
        {!cab &&
          Array.from({ length: Math.ceil(width / 95) }, (_, i) => (
            <path
              key={i}
              d={"M" + i * 95 + " " + (y(i * 95) + 8) + "l7 280h11l4-280Z"}
              fill="#142c43"
              opacity=".82"
            />
          ))}
        {!rail && !cab && (
          <g
            transform={
              "translate(" +
              width * 0.84 +
              " " +
              (y(width * 0.84) - 29 * scale) +
              ") scale(" +
              scale +
              ")"
            }
          >
            <Stop />
          </g>
        )}
      </svg>
      <div className="vehicles" ref={ref}>
        {Array.from({ length: units }, (_, i) => (
          <div
            key={i}
            className="coach"
            data-vehicle={hero.index}
            style={{
              width: len,
              transform:
                "translate(" +
                (width * 0.07 - len / 2 - len * i) +
                "px," +
                (y(width * 0.07) - height) +
                "px) rotate(" +
                angle(width * 0.07) +
                "deg)",
            }}
          >
            {rail ? (
              <Coach first={!i} last={i === units - 1} />
            ) : cab ? (
              <Taxi />
            ) : (
              <Bus />
            )}
          </div>
        ))}
      </div>
      <div
        className={"verge " + (rail ? "poles" : cab ? "dividers" : "pines")}
      />
    </div>
  );
}
