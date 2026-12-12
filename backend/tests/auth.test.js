const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const express = require("express");

process.env.ADMIN_PASSWORD = "test-admin-password";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  createJsonProfileRepository,
  profileRepository,
} = require("../src/repositories/profile.repository");
const profilePath = path.join(__dirname, "../src/data/profile.json");
const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "perfil-auth-test-"));
const isolatedRepository = createJsonProfileRepository(
  path.join(temporaryDirectory, "profile.json"),
);
isolatedRepository.write(JSON.parse(fs.readFileSync(profilePath, "utf8")));
const originalRepositoryMethods = {
  read: profileRepository.read,
  write: profileRepository.write,
  update: profileRepository.update,
};
Object.assign(profileRepository, {
  read: isolatedRepository.read,
  write: isolatedRepository.write,
  update: isolatedRepository.update,
});

const authRoutes = require("../src/routes/auth.routes");
const requireAuth = require("../src/middlewares/auth.middleware");
const profileRoutes = require("../src/routes/profile.routes");
const aiRoutes = require("../src/routes/ai.routes");

const app = express();
app.set("trust proxy", 1);
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/ai", aiRoutes);
app.get("/protected", requireAuth, (_req, res) => res.json({ ok: true }));

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  Object.assign(profileRepository, originalRepositoryMethods);
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
});

test("enforces one admin session, authorized logout, and failed-login limit", async () => {
  const request = (path, options = {}) => fetch(`${baseUrl}${path}`, options);
  const login = (password, clientIp = "198.51.100.10") =>
    request("/api/auth/login", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": clientIp,
      },
      body: JSON.stringify({ password }),
    });
  const protectedRequest = (token, method = "GET") =>
    request(method === "GET" ? "/protected" : "/api/auth/logout", {
      method,
      headers: { "x-admin-token": token },
    });

  const publicOriginLogin = await request("/api/auth/login", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://rjpacheco.tail972651.ts.net",
    },
    body: JSON.stringify({ password: "test-admin-password" }),
  });
  assert.equal(publicOriginLogin.status, 403);

  const profileResponse = await request("/api/profile");
  assert.equal(profileResponse.status, 200);
  const publicProfile = await profileResponse.json();
  assert.equal(Object.hasOwn(publicProfile, "pdfCertifications"), false);
  assert.equal(Object.hasOwn(publicProfile, "visits"), false);
  assert.equal(Object.hasOwn(publicProfile, "userIds"), false);
  const visitWithoutConsent = await request("/api/profile/visit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ cookieConsent: false, userId: "attacker-chosen-id" }),
  });
  assert.equal(visitWithoutConsent.status, 400);
  const visitWithConsent = await request("/api/profile/visit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ cookieConsent: true, userId: "attacker-chosen-id" }),
  });
  assert.equal(visitWithConsent.status, 200);
  const setCookie = visitWithConsent.headers.get("set-cookie");
  assert.ok(setCookie);
  const cookie = setCookie.split(";")[0];
  const repeatedVisit = await request("/api/profile/visit", {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({ cookieConsent: true, userId: "other-attacker-id" }),
  });
  assert.equal(repeatedVisit.status, 200);
  const backendSkills = await request("/api/profile/skills?category=backend");
  assert.equal(backendSkills.status, 200);
  assert.ok((await backendSkills.json()).every((skill) => skill.category === "backend"));
  const askAI = async (query) => {
    const response = await request(`/api/ai/ask?query=${encodeURIComponent(query)}`);
    assert.equal(response.status, 200);
    return (await response.json()).answer;
  };
  const currentJobAnswer = await askAI("¿Dónde trabaja actualmente?");
  assert.match(currentJobAnswer, /Grupo Salinas - Banco Azteca/);
  assert.doesNotMatch(currentJobAnswer, /más de 5 años/);
  const architectureAnswer = await askAI("¿Cómo está construida la página?");
  assert.match(architectureAnswer, /Certificaciones PDF/);
  assert.match(architectureAnswer, /Contador de visitas/);
  assert.doesNotMatch(architectureAnswer, /Netlify|Render/);
  const sectionsAnswer = await askAI("¿Cuántas secciones tiene la página?");
  assert.match(sectionsAnswer, /9 secciones visibles/);
  assert.match(sectionsAnswer, /Formación académica/);
  assert.match(await askAI("¿Dónde está desplegada?"), /todavía no está configurado/);
  assert.match(await askAI("¿Qué nivel tiene Angular?"), /Angular.*advanced/);
  const visitCount = await request("/api/profile/visits");
  assert.equal(visitCount.status, 401);
  const publicPdfs = await request("/api/profile/pdf-certifications");
  assert.equal(publicPdfs.status, 200);
  const certificates = await publicPdfs.json();
  assert.ok(Array.isArray(certificates));
  assert.ok(
    certificates.every(
      (certificate) =>
        typeof certificate.id === "string" &&
        typeof certificate.name === "string" &&
        typeof certificate.issuer === "string" &&
        typeof certificate.date === "string" &&
        !Object.hasOwn(certificate, "translations"),
    ),
  );
  assert.equal(
    (
      await request("/api/profile/pdf-certifications", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await request("/api/profile/pdf-certifications/123e4567-e89b-42d3-a456-426614174000/translation", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Translated certificate", issuer: "Issuer" }),
      })
    ).status,
    404,
  );

  assert.equal((await request("/api/auth/logout", { method: "POST" })).status, 401);

  const firstLogin = await login("test-admin-password");
  assert.equal(firstLogin.status, 200);
  const firstToken = (await firstLogin.json()).token;
  assert.equal((await protectedRequest(firstToken)).status, 200);
  const authorizedVisitCount = await request("/api/profile/visits", {
    headers: { "x-admin-token": firstToken },
  });
  assert.equal(authorizedVisitCount.status, 200);
  assert.equal(typeof (await authorizedVisitCount.json()).visits, "number");

  const secondLogin = await login("test-admin-password");
  assert.equal(secondLogin.status, 200);
  const secondToken = (await secondLogin.json()).token;
  assert.notEqual(secondToken, firstToken);
  assert.equal((await protectedRequest(firstToken)).status, 401);
  assert.equal(
    (await request("/api/auth/session", { headers: { "x-admin-token": secondToken } })).status,
    200,
  );
  assert.equal((await request("/api/auth/session")).status, 401);
  assert.equal((await protectedRequest(firstToken, "POST")).status, 401);
  assert.equal((await protectedRequest(secondToken)).status, 200);

  const invalidPdf = new FormData();
  invalidPdf.append("pdf", new Blob(["not a PDF"], { type: "application/pdf" }), "invalid.pdf");
  invalidPdf.append("name", "Invalid certificate");
  assert.equal(
    (
      await request("/api/profile/pdf-certifications", {
        method: "POST",
        headers: { "x-admin-token": secondToken },
        body: invalidPdf,
      })
    ).status,
    400,
  );

  assert.equal((await protectedRequest(secondToken, "POST")).status, 200);
  assert.equal((await protectedRequest(secondToken)).status, 401);

  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await login("incorrect-password");
    assert.equal(response.status, 401);
    const payload = await response.json();
    assert.equal(payload.remainingAttempts, 4 - attempt);
    assert.ok(payload.retryAfterSeconds > 0);
  }
  assert.equal((await login("test-admin-password", "198.51.100.11")).status, 200);
  const blockedResponse = await login("incorrect-password");
  assert.equal(blockedResponse.status, 429);
  const blockedPayload = await blockedResponse.json();
  assert.equal(blockedPayload.remainingAttempts, 0);
  assert.ok(blockedPayload.retryAfterSeconds > 0);
});

test("expires an administrative session after the configured TTL", async () => {
  process.env.ADMIN_SESSION_TTL_MS = "1000";
  const authController = require("../src/controllers/auth.controller");
  const isolatedAuth = authController.createAuthController();
  let token;
  await isolatedAuth.login(
    { body: { password: "test-admin-password" }, rateLimit: undefined },
    { json: (payload) => { token = payload.token; } },
  );
  assert.ok(token);
  assert.equal(await isolatedAuth.validateToken(token), true);
  await new Promise((resolve) => setTimeout(resolve, 1100));
  assert.equal(await isolatedAuth.validateToken(token), false);
});
