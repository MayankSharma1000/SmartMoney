/* index.html sets the first theme before anything is drawn; keep the two in step. */
const KEY = "sm-theme";
const system = window.matchMedia("(prefers-color-scheme: dark)");

/** "auto", "light" or "dark". */
export const chosenTheme = () => localStorage.getItem(KEY) || "auto";

const show = () => {
  const chosen = chosenTheme();
  document.documentElement.dataset.theme =
    chosen === "auto" ? (system.matches ? "dark" : "light") : chosen;
};

export const chooseTheme = (theme) => {
  localStorage.setItem(KEY, theme);
  show();
};

system.addEventListener("change", show);
