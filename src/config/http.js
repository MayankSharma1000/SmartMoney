import axios from "axios";

import { API_URL } from "./api";

/** Every request goes through here. The browser adds the login cookie itself. */
const http = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    /* The server needs this to know which day "today" is. */
    "X-Timezone": Intl.DateTimeFormat().resolvedOptions().timeZone
  }
});

const body = (response) => response.data;

export const api = {
  get: (url, params) => http.get(url, { params }).then(body),
  post: (url, data) => http.post(url, data).then(body),
  put: (url, data) => http.put(url, data).then(body),
  patch: (url, data) => http.patch(url, data).then(body),
  delete: (url, data) => http.delete(url, { data }).then(body)
};

/** Calls `onExpired` when the server says the login is no longer valid. */
export const watchForExpiredLogin = (onExpired) => {
  const id = http.interceptors.response.use(undefined, (error) => {
    if (error.response?.status === 401) onExpired();
    return Promise.reject(error);
  });

  return () => http.interceptors.response.eject(id);
};

/** The server's own explanation when there is one. */
export const errorMessage = (error, fallback) =>
  error.response?.data?.message || fallback;
