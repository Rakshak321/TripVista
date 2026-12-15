import { useEffect, useState } from "react";
export function useQuery(query) {
  const [matches, set] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query),
      onChange = () => set(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}
export default function useReducedMotion() {
  return useQuery("(prefers-reduced-motion: reduce)");
}
