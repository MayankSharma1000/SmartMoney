import { lazy } from "react";

const RELOADED = "sm-reloaded-at";
const WAIT = 10000;

/* A new version of the site removes the old files, and a lost reply never ends. Both need a reload. */
const reloadOnce = (error) => {
  const last = Number(sessionStorage.getItem(RELOADED));
  if (Date.now() - last < 60000) throw error;

  sessionStorage.setItem(RELOADED, Date.now());
  window.location.reload();
  /* Keeps "Loading" on screen until the reload happens. */
  return new Promise(() => {});
};

const inTime = (work) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("This screen took too long.")), WAIT);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });

const loaders = [];

/** A screen whose code is downloaded when it is needed, or earlier by `loadScreens`. */
const screen = (load) => {
  loaders.push(load);
  return lazy(() => inTime(load()).catch(reloadOnce));
};

export const Shell = screen(() => import("./components/Shell"));
export const Home = screen(() => import("./pages/Home"));
export const Activity = screen(() => import("./pages/Activity"));
export const Plan = screen(() => import("./pages/Plan"));
export const Wealth = screen(() => import("./pages/Wealth"));
export const Debt = screen(() => import("./pages/Debt"));
export const Learn = screen(() => import("./pages/Learn"));
export const Ask = screen(() => import("./pages/Ask"));
export const Account = screen(() => import("./pages/Account"));
export const Register = screen(() => import("./pages/Register"));
export const Setup = screen(() => import("./pages/Setup"));
export const Login = screen(() => import("./pages/Login"));
export const Grow = screen(() => import("./pages/Grow"));
export const IncomePlan = screen(() => import("./pages/IncomePlan"));
export const Lesson = screen(() => import("./pages/Lesson"));
export const Practice = screen(() => import("./pages/Practice"));
export const Scams = screen(() => import("./pages/Scams"));
export const Recover = screen(() => import("./pages/Recover"));
export const NotFound = screen(() => import("./pages/NotFound"));

/** Downloads every screen while nothing else is happening, so each one opens at once. */
export const loadScreens = () => {
  if (navigator.connection?.saveData) return undefined;

  const timer = setTimeout(async () => {
    /* One at a time, so this never slows down what someone is doing. */
    for (const load of loaders) await load().catch(() => {});
  }, 1500);
  return () => clearTimeout(timer);
};
