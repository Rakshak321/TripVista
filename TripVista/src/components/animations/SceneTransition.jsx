import React, { Suspense } from "react";
import { motion, useIsPresent } from "framer-motion";
import { MotionState, useMotionState } from "../../hooks/useHeroAnimation";
import Film from "../../cinematic/environments/Film";
import Stage from "../../cinematic/camera/Stage";
import { films } from "../../config/cinematicScenes";
import AnimatedClouds, { Birds } from "./AnimatedClouds";
export default function SceneTransition({ hero, target, off }) {
  const { Scene, background, index, position, timing } = hero;
  const present = useIsPresent(),
    state = useMotionState(),
    paused = state.paused || !present || target !== index;
  return (
    <motion.div
      className={"landscape scene-" + index + (paused ? " paused" : "")}
      data-scene={index}
      initial={
        off
          ? false
          : {
              opacity: 0,
              ...([1, 2].includes(index)
                ? { scale: 1.13 }
                : index === 3
                  ? { y: 60 }
                  : index === 5
                    ? { x: 90 }
                    : index === 4
                      ? { x: -110 }
                      : {}),
            }
      }
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      exit={{
        opacity: [1, 1, 0],
        transition: { duration: off ? 0 : timing.scene, times: [0, 0.72, 1] },
      }}
      transition={{ duration: off ? 0 : timing.scene, ease: "easeInOut" }}
    >
      <MotionState.Provider value={{ ...state, paused }}>
        {background && (
          <Film
            photo={hero.photo}
            id={films[index]}
            priority
            className="scenery"
          />
        )}
        <div className="sky-shade" />
        <Suspense fallback={null}>
          {[0, 4, 5, 6].includes(index) ? (
            <>
              {index === 0 && <Birds />}
              {state.high && index === 0 && <AnimatedClouds />}
              <Stage
                type={index}
                className="vehicle-stage"
                fallback={<Scene hero={hero} />}
              />
            </>
          ) : index === 9 ? (
            <>
              <Scene hero={hero} />
              <Stage type="earth" className="money-earth">
                <div className="mini-earth" />
              </Stage>
            </>
          ) : (
            <Scene hero={hero} />
          )}
          {index === 8 && (
            <div className="departures">
              <b>DEPARTURES</b>
              {["SIN   09:20", "CDG   10:40", "DXB   11:15"].map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
          )}
        </Suspense>
      </MotionState.Provider>
    </motion.div>
  );
}
