import { sendRequest } from "./utils/request";

/* Every request to the server goes through here. The browser adds the login cookie itself. */

/* Empty means "same address as the app", which is the normal setup. */
const BASE = `${import.meta.env.VITE_API_URL?.replace(/\/$/, "") || ""}/api`;

/* The server needs this to know which day "today" is. */
const TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

const OFFLINE = "We could not reach SmartMoney. Check your connection and try again.";

const TOO_SLOW = "That took too long. Check whether it saved before you try again.";

const listeners = new Set();

/** Calls `listener` when the server says the login is no longer valid. */
export const onLoggedOut = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** An error whose `message` is ready to show. */
const problem = (message, status = 0) => Object.assign(new Error(message), { status });

/** `repeat` is for a POST that is safe to send again. */
const request = async (method, path, body, { repeat } = {}) => {
  let result;
  try {
    result = await sendRequest(BASE + path, {
      method,
      credentials: "include",
      headers: {
        "X-Timezone": TIMEZONE,
        ...(body !== undefined && { "Content-Type": "application/json" })
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    }, { repeat });
  } catch (error) {
    throw problem(error.name === "TimeoutError" && method !== "GET" && !repeat ? TOO_SLOW : OFFLINE);
  }

  const { status, ok, answer } = result;
  if (ok && answer) return answer;

  if (status === 401) listeners.forEach((listener) => listener());
  throw problem(answer?.message || OFFLINE, status);
};

export const api = {
  get: (path) => request("GET", path),
  post: (path, body = {}, options) => request("POST", path, body, options),
  put: (path, body) => request("PUT", path, body),
  patch: (path, body) => request("PATCH", path, body),
  delete: (path, body) => request("DELETE", path, body)
};
