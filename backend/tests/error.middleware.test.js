const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const express = require("express");
const errorMiddleware = require("../src/middlewares/error.middleware");

const app = express();
app.use(express.json());
app.post("/json", (_req, res) => res.json({ ok: true }));
app.get("/error", () => {
  throw new Error("sensitive internal detail");
});
app.use(errorMiddleware);

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("returns a controlled 400 for malformed JSON", async () => {
  const response = await fetch(`${baseUrl}/json`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{invalid}",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "JSON inválido." });
});

test("does not expose internal errors", async () => {
  const response = await fetch(`${baseUrl}/error`);

  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    error: "Error interno del servidor",
  });
});
