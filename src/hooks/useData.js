import { useEffect, useState } from "react";

import { api } from "../api";

/*
 * The last answer for each address, so going back to a screen shows it at once
 * while a fresh copy loads.
 */
const answers = new Map();
const screens = new Set();

/** Call after saving anything: every number on screen may have changed. */
export const refresh = () => Promise.all([...screens].map((reload) => reload()));

/** Runs `load` on every refresh, for a screen that asks in its own way. Returns how to stop. */
export const onRefresh = (load) => {
  screens.add(load);
  return () => screens.delete(load);
};

/** Call when the person changes, so nobody sees someone else's money. */
export const forgetData = () => answers.clear();

/** `{ data, error, loading }` for one address. */
export const useData = (path) => {
  const [state, setState] = useState({ path, data: answers.get(path), error: "" });

  useEffect(() => {
    let current = true;
    /* A slow answer to an older question must not replace a newer one. */
    const load = async () => {
      try {
        const { data } = await api.get(path);
        answers.set(path, data);
        if (current) setState({ path, data, error: "" });
      } catch (error) {
        if (current) setState({ path, data: answers.get(path), error: error.message });
      }
    };

    load();
    screens.add(load);
    return () => {
      current = false;
      screens.delete(load);
    };
  }, [path]);

  const shown = state.path === path ? state : { data: answers.get(path) ?? state.data, error: "" };
  return { ...shown, loading: !shown.data && !shown.error };
};
