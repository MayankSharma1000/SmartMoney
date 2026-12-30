/*
 * Sends one request with a time limit. Without one, a single lost reply leaves
 * the page loading until someone refreshes it.
 *
 * Reading (GET) and setting something to a value (PUT) are safe to repeat, so
 * they are tried three times. Anything else is tried once, because the first try
 * may have worked, unless the caller says it is safe with `repeat`.
 */
export const REPEAT_LIMITS = [5000, 10000, 20000];
export const ONCE_LIMITS = [30000];

/* The server is starting, or was too busy to answer. */
const TRY_AGAIN = [502, 503, 504];

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const once = async (url, options, limit, send) => {
  const response = await send(url, { ...options, signal: AbortSignal.timeout(limit) });
  /* No JSON means something other than our server answered, such as a proxy. */
  const answer = await response.json().catch((error) => {
    if (error.name === "SyntaxError") return null;
    throw error;
  });
  return { status: response.status, ok: response.ok, answer };
};

/** `{ status, ok, answer }`, or an error whose name is "TimeoutError" when time ran out. */
export const sendRequest = async (url, options, { send = fetch, pause = 400, limits, repeat } = {}) => {
  const safe = repeat ?? ["GET", "PUT"].includes(options.method);
  const tries = limits ?? (safe ? REPEAT_LIMITS : ONCE_LIMITS);

  for (const [index, limit] of tries.entries()) {
    const last = index === tries.length - 1;
    try {
      const result = await once(url, options, limit, send);
      if (last || !TRY_AGAIN.includes(result.status)) return result;
    } catch (error) {
      if (last || globalThis.navigator?.onLine === false) throw error;
    }
    await wait(pause * (index + 1));
  }
};
