const { Router } = require("express");
const { rateLimit } = require("express-rate-limit");
const requireAuth = require("../middlewares/auth.middleware");
const requireAdminOrigin = require("../middlewares/admin-origin.middleware");
const asyncHandler = require("../middlewares/async-handler");
const { writeAdminAudit } = require("../utils/admin-audit");
const { login, logout } = require("../controllers/auth.controller");

const router = Router();
const loginWindowMs = 15 * 60 * 1000;

const getRetryAfterSeconds = (req) => {
  const resetTime = req.rateLimit?.resetTime;
  const resetAt = resetTime instanceof Date ? resetTime.getTime() : Date.now() + loginWindowMs;
  return Math.max(0, Math.ceil((resetAt - Date.now()) / 1000));
};

const loginRateLimit = rateLimit({
  windowMs: loginWindowMs,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    writeAdminAudit("login", "blocked", "rate limit");
    res.status(429).json({
      error: "Se agotaron los intentos de inicio de sesión.",
      remainingAttempts: 0,
      retryAfterSeconds: getRetryAfterSeconds(req),
    });
  },
});

router.post("/login", requireAdminOrigin, loginRateLimit, asyncHandler(login));
router.get("/session", requireAdminOrigin, requireAuth, (_req, res) => res.json({ ok: true }));
router.post("/logout", requireAdminOrigin, requireAuth, asyncHandler(logout));

module.exports = router;
