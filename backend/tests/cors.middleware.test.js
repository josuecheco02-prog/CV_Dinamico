const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const express = require("express");

process.env.FRONTEND_URL =
  "http://localhost:8080,http://localhost:8081,https://rjpacheco.tail972651.ts.net,https://rjpacheco.tail972651.ts.net:8443";

const corsMiddleware = require("../src/middlewares/cors.middleware");
const app = express();
app.use(corsMiddleware);
app.get("/health", (_req, res) => res.json({ status: "ok" }));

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

test("allows local, development, and Tailscale frontend origins", async () => {
  for (const origin of [
    "http://localhost:8080",
    "http://localhost:8081",
    "http://localhost:4200",
    "https://rjpacheco.tail972651.ts.net",
    "https://rjpacheco.tail972651.ts.net:8443",
  ]) {
    const response = await fetch(`${baseUrl}/health`, {
      headers: { Origin: origin },
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), origin);
  }
});

test("rejects an unauthorized origin with 403 and no CORS header", async () => {
  const response = await fetch(`${baseUrl}/health`, {
    headers: { Origin: "https://origen-no-autorizado.example" },
  });

  assert.equal(response.status, 403);
  assert.equal(response.headers.get("access-control-allow-origin"), null);
  assert.deepEqual(await response.json(), { error: "Origen no permitido." });
});

test("allows the profile version header in cross-origin preflight requests", async () => {
  const response = await fetch(`${baseUrl}/health`, {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:8080",
      "Access-Control-Request-Method": "PUT",
      "Access-Control-Request-Headers": "x-profile-version,x-admin-token",
    },
  });

  assert.equal(response.status, 204);
  assert.match(response.headers.get("access-control-allow-headers"), /x-profile-version/i);
});
