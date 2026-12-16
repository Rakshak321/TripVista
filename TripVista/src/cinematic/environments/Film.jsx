import React, { useEffect, useRef } from "react";
import { useMotionState } from "../../hooks/useHeroAnimation";
import useSceneVisibility from "../../hooks/useSceneVisibility";
import { filmUrl } from "../../config/cinematicScenes";
import { img } from "../../../model";
export default function Film({
  id,
  photo,
  play = true,
  children,
  style,
  className = "",
  priority = false,
}) {
  const [ref, visible] = useSceneVisibility(),
    video = useRef(),
    { lite, paused, high, introVisible } = useMotionState();
  const canPlay = id && !introVisible && !lite && !window.tripPhotos && play;
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (!visible || paused || !canPlay) v.pause();
    else v.play().catch(() => {});
  }, [visible, paused, id, canPlay, high]);
  const poster = id && !window.tripPhotos ? filmUrl(id, "webp") : img(photo);
  return (
    <div
      ref={ref}
      style={style}
      className={"film " + className}
      aria-hidden="true"
    >
      <img
        src={photo ? img(photo) : poster}
        srcSet={
          photo && !window.tripPhotos
            ? img(photo, 640) + " 640w, " + img(photo) + " 1600w"
            : undefined
        }
        sizes={priority ? "100vw" : "(min-width:900px) 45vw, 100vw"}
        loading={priority ? "eager" : "lazy"}
        alt=""
      />
      {canPlay && visible && (
        <video
          key={id}
          ref={video}
          src={filmUrl(id === 14016 && !high ? id + "-sm" : id)}
          muted
          loop
          playsInline
          poster={poster}
          onPlaying={(e) => e.currentTarget.classList.add("playing")}
          onError={(e) => e.currentTarget.classList.remove("playing")}
        />
      )}
      {children}
    </div>
  );
}
