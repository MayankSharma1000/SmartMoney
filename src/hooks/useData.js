import { useEffect, useState } from "react";

import { api } from "../api";

/*
 * The last answer for each address, so going back to a screen shows it at once
 * while a fresh copy loads.
 */
const answers = new Map();

/* What is on screen now: `{ path, load, show }`, or `{ load }` for a screen that asks in its own way. */
const screens = new Set();

/* Addresses kept ready for screens that are not open yet. */
const early = new Set();

/* Goes up when the person changes, so a late answer about someone else is dropped. */
let person = 0;

/*
 * Requests are numbered. An answer counts only if it was asked for after the last
 * change, and after the answer already shown. Otherwise a slow old reply could
 * make a new record disappear again.
 */
let asked = 0;
let lastChange = 0;
const shownNumber = new Map();

const put = (path, data) => {
  answers.set(path, data);
  for (const screen of screens) if (screen.path === path) screen.show(data);
};

const ask = async (path) => {
  asked += 1;
  const number = asked;
  const who = person;
  const isOld = () => who !== person || number <= lastChange || number <= (shownNumber.get(path) ?? 0);

  try {
    const { data } = await api.get(path);
    if (isOld()) return;
    shownNumber.set(path, number);
    put(path, data);
  } catch (error) {
    if (!isOld()) throw error;
  }
};

/** Gets an answer before a screen needs it. If it fails, the screen asks again itself. */
export const preload = (path) => {
  early.add(path);
  if (!answers.has(path)) ask(path).catch(() => {});
};

/** Changes an answer we already have, to show something at once. */
export const patchData = (matches, change) => {
  for (const [path, data] of [...answers]) {
    if (!matches(path)) continue;
    shownNumber.set(path, asked);
    put(path, change(data, path));
  }
};

/** Call after saving anything: every number on screen may have changed. */
export const refresh = () => {
  lastChange = asked;
  const open = new Set([...screens].map((screen) => screen.path));
  const waiting = [...early].filter((path) => !open.has(path));
  /* Old answers nobody is looking at would only be wrong later. */
  for (const path of answers.keys()) if (!open.has(path) && !early.has(path)) answers.delete(path);

  return Promise.all([
    ...[...screens].map((screen) => screen.load()),
    ...waiting.map((path) => ask(path).catch(() => answers.delete(path)))
  ]);
};

const LONGEST_WAIT = 1000;

/** Like `refresh`, but a slow connection never holds up a form that has been saved. */
export const refreshSoon = () =>
  Promise.race([refresh(), new Promise((done) => setTimeout(done, LONGEST_WAIT))]);

/** Runs `load` on every refresh, for a screen that asks in its own way. Returns how to stop. */
export const onRefresh = (load) => {
  const screen = { load };
  screens.add(screen);
  return () => screens.delete(screen);
};

/** Call when the person changes, so nobody sees someone else's money. */
export const forgetData = () => {
  person += 1;
  answers.clear();
  early.clear();
};

/** `{ data, error, loading }` for one address. */
export const useData = (path) => {
  const [state, setState] = useState({ path, data: answers.get(path), error: "" });

  useEffect(() => {
    const show = (data) => setState({ path, data, error: "" });
    const load = () =>
      ask(path).catch((error) => {
        if (screens.has(screen)) setState({ path, data: answers.get(path), error: error.message });
      });
    const screen = { path, load, show };

    screens.add(screen);
    load();
    return () => screens.delete(screen);
  }, [path]);

  const shown = state.path === path ? state : { data: answers.get(path) ?? state.data, error: "" };
  return { ...shown, loading: !shown.data && !shown.error };
};
