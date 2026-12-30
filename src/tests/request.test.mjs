import assert from "node:assert/strict";
import { test } from "node:test";

import { sendRequest } from "../utils/request.js";

const good = () => new Response('{"success":true}', { status: 200 });

/* A reply that never comes, like a lost connection. */
const never = (url, { signal }) =>
  new Promise((resolve, reject) => signal.addEventListener("abort", () => reject(signal.reason)));

/** Answers with each step in turn, and counts the tries. */
const play = (...steps) => {
  const send = (...details) => steps[send.tries++](...details);
  send.tries = 0;
  return send;
};

test("reading tries again when a reply is lost", async () => {
  const send = play(never, good);
  const { answer } = await sendRequest("/x", { method: "GET" }, { send, pause: 1, limits: [20, 1000] });
  assert.deepEqual(answer, { success: true });
  assert.equal(send.tries, 2);
});

test("reading tries again when the connection drops or the server is waking up", async () => {
  const send = play(() => Promise.reject(new TypeError("Failed")), () => new Response("{}", { status: 503 }), good);
  assert.equal((await sendRequest("/x", { method: "GET" }, { send, pause: 1 })).ok, true);
  assert.equal(send.tries, 3);
});

test("reading stops in the end, with an error", async () => {
  const send = play(never, never);
  await assert.rejects(sendRequest("/x", { method: "GET" }, { send, pause: 1, limits: [10, 10] }), { name: "TimeoutError" });
  assert.equal(send.tries, 2);
});

test("adding and deleting are never sent twice", async () => {
  for (const method of ["POST", "PATCH", "DELETE"]) {
    const send = play(() => Promise.reject(new TypeError("Failed")), good);
    await assert.rejects(sendRequest("/x", { method }, { send, pause: 1 }));
    assert.equal(send.tries, 1, method);
  }
});

test("adding is repeated only when the caller says it is safe", async () => {
  const send = play(() => Promise.reject(new TypeError("Failed")), good);
  assert.equal((await sendRequest("/x", { method: "POST" }, { send, pause: 1, repeat: true })).ok, true);
  assert.equal(send.tries, 2);
});

test("a refusal is an answer, not a reason to try again", async () => {
  const send = play(() => new Response('{"message":"No"}', { status: 401 }), good);
  assert.equal((await sendRequest("/x", { method: "GET" }, { send, pause: 1 })).status, 401);
  assert.equal(send.tries, 1);
});
