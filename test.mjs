import { once } from "node:events";
import test from "node:test";
import assert from "node:assert/strict";
process.env.PORT = "0";
process.env.DB_FILE = ":memory:";
const { server } = await import("./server.mjs");
if (!server.listening) await once(server, "listening");
test("registration, overlap prevention, cancellation and check-in", async (t) => {
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  const send = (path, body, method = "POST") =>
    fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  const patient = (
    await (await send("/patients", { name: "Demo patient" })).json()
  ).id;
  const v = {
    patient,
    doctor: 0,
    time: "16:30",
    day: new Date().toISOString().slice(0, 10),
  };
  const book = (data) => send("/visits", { ...v, ...data });
  const change = (id, status) => send("/visits/" + id, { status }, "PATCH");
  const { id } = await (await book()).json();
  assert.equal((await book({ patient: 1 })).status, 409);
  assert.equal((await book({ doctor: 1 })).status, 409);
  assert.equal((await change(id, 3)).status, 200);
  const next = await (await book()).json();
  assert.equal((await change(next.id, 2)).status, 409);
  for (const s of [1, 2]) assert.equal((await change(next.id, s)).status, 200);
});
