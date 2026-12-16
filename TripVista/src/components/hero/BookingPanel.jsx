import React, { forwardRef, useLayoutEffect, useRef } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { useMotionState } from "../../hooks/useHeroAnimation";
import { timing } from "../../data/heroConfig";
import CategoryTabs from "./CategoryTabs";
export default forwardRef(function BookingPanel({ k, select, children }, ref) {
  const { off } = useMotionState(),
    body = useRef(),
    wrap = useRef(),
    previous = useRef();
  useLayoutEffect(() => {
    const el = wrap.current;
    const ro = new ResizeObserver(() => {
      const h = body.current?.offsetHeight;
      if (!h || h === previous.current) return;
      if (previous.current && !off) {
        const current = el.style.height ? el.offsetHeight : previous.current;
        gsap.fromTo(
          el,
          { height: current },
          {
            height: h,
            overwrite: true,
            duration: timing.form,
            ease: "power2.out",
            clearProps: "height",
          },
        );
      }
      previous.current = h;
    });
    ro.observe(body.current);
    return () => {
      ro.disconnect();
      gsap.killTweensOf(el);
      el.style.height = "";
    };
  }, [off, k]);
  return (
    <motion.div
      className="engine box"
      ref={ref}
      initial={off ? false : { y: 15, opacity: 0.2 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.42, ease: "easeOut" }}
    >
      <CategoryTabs k={k} select={select} />
      <div ref={wrap}>
        <motion.div
          key={k}
          className="form-body"
          ref={body}
          initial={off ? false : { opacity: 0.35 }}
          animate={{ opacity: 1 }}
          transition={{ duration: timing.form }}
        >
          {children}
        </motion.div>
      </div>
    </motion.div>
  );
});
