const { createHash, randomUUID, timingSafeEqual } = require("crypto");
const { adminSessionRepository, createMemoryAdminSessionRepository } = require("../repositories/admin-session.repository");
const { writeAdminAudit } = require("../utils/admin-audit");

const safeCompare = (a, b) => {
  const hash = (value) =>
    createHash("sha256").update(typeof value === "string" ? value : "").digest();
  const aHash = hash(a);
  const bHash = hash(b);
  return timingSafeEqual(aHash, bHash);
};

const hashToken = (token) => createHash("sha256").update(token).digest("hex");

const createAuthController = (sessionRepository = createMemoryAdminSessionRepository()) => {
  const sessionTtlMs = Math.max(
    1_000,
    Number.parseInt(process.env.ADMIN_SESSION_TTL_MS || "", 10) || 30 * 60 * 1000,
  );

  const login = async (req, res) => {
    const { password } = req.body;

    if (!password || typeof password !== "string") {
      writeAdminAudit("login", "rejected", "missing password");
      return res.status(400).json({ error: "Contraseña requerida." });
    }

    if (!safeCompare(password, process.env.ADMIN_PASSWORD ?? "")) {
      const resetTime = req.rateLimit?.resetTime;
      const resetAt = resetTime instanceof Date ? resetTime.getTime() : Date.now();
      writeAdminAudit("login", "denied", "invalid password");
      return res.status(401).json({
        error: "La contraseña es incorrecta.",
        remainingAttempts: req.rateLimit?.remaining ?? 0,
        retryAfterSeconds: Math.max(0, Math.ceil((resetAt - Date.now()) / 1000)),
      });
    }

    const token = randomUUID();
    await sessionRepository.create(hashToken(token), Date.now() + sessionTtlMs);
    writeAdminAudit("login", "success");
    return res.json({ token });
  };

  const logout = async (req, res) => {
    const token = req.headers["x-admin-token"];
    if (token) await sessionRepository.revoke(hashToken(token));
    writeAdminAudit("logout", "success");
    return res.json({ ok: true });
  };

  const validateToken = async (token) => {
    if (!token || typeof token !== "string") return false;
    const valid = await sessionRepository.validateAndRefresh(
      hashToken(token),
      Date.now() + sessionTtlMs,
    );
    if (!valid) writeAdminAudit("session", "expired");
    return valid;
  };

  return { login, logout, validateToken };
};

const authController = createAuthController(adminSessionRepository);
authController.createAuthController = createAuthController;
authController.sessionRepository = adminSessionRepository;

module.exports = authController;
