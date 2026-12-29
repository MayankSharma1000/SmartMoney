import axios from "axios";

/* The server needs the user's timezone to know which day "today" is. */
axios.defaults.headers.common["X-Timezone"] =
  Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Calls `onExpired` when the server says the login is no longer valid. */
export const watchForExpiredLogin = (onExpired) => {
  const id = axios.interceptors.response.use(undefined, (error) => {
    const wasLoggedIn = Boolean(error.config?.headers?.Authorization);

    if (error.response?.status === 401 && wasLoggedIn) onExpired();

    return Promise.reject(error);
  });

  return () => axios.interceptors.response.eject(id);
};
