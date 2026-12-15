import React from "react";
import AnimatedRoute from "../animations/AnimatedRoute";
export default function AnimatedHeading({ hero, lang, chosen }) {
  const flight = hero.index === 0,
    home = flight && (!chosen || lang !== "English");
  const title = flight
    ? "Above the Clouds, Beyond the Ordinary."
    : hero.heading;
  const words = title.split(" "),
    accent = words.pop();
  return (
    <h1
      key={String(chosen) + hero.index + lang}
      className={home ? "" : "long-title"}
      aria-live="polite"
    >
      <span>
        {home ? (
          lang === "English" ? (
            <>
              Where to <em>next?</em>
            </>
          ) : (
            "अगली मंज़िल कहाँ?"
          )
        ) : (
          <>
            {words.join(" ")} <em>{accent}</em>
          </>
        )}
      </span>
      {home && <AnimatedRoute />}
    </h1>
  );
}
