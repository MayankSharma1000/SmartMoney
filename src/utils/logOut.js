import { api } from "../api";

/**
 * Opens the first screen with a full reload, so nothing about this person stays
 * in memory. Browsers also keep a copy of the old page for the Back button: it is
 * left blank, and loads again if someone goes back to it.
 */
export const startAgain = () => {
  document.body.hidden = true;
  window.addEventListener("pageshow", () => window.location.reload());
  window.location.assign("/");
};

export const logOut = async () => {
  await api.post("/auth/logout");
  startAgain();
};
