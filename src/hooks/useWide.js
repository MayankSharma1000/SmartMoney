import { useSyncExternalStore } from "react";

/* The same width at which app.css switches to the computer layout. */
const wide = window.matchMedia("(min-width: 900px)");

const watch = (changed) => {
  wide.addEventListener("change", changed);
  return () => wide.removeEventListener("change", changed);
};

/** True on a computer-sized window, for things a phone does not load at all. */
export const useWide = () => useSyncExternalStore(watch, () => wide.matches);
