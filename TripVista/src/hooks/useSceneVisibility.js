import { useState, useEffect, useRef } from "react";
export default function useSceneVisibility(margin = "0px") {
  const ref = useRef(null),
    [visible, set] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => set(entry.isIntersecting),
      { rootMargin: margin },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [margin]);
  return [ref, visible];
}
