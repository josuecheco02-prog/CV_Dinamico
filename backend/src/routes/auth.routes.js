const { Router } = require("express");
const { rateLimit } = require("express-rate-limit");
const requireAuth = require("../middlewares/auth.middleware");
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
    res.status(429).json({
      error: "Se agotaron los intentos de inicio de sesión.",
      remainingAttempts: 0,
      retryAfterSeconds: getRetryAfterSeconds(req),
    });
  },
});

router.post("/login", loginRateLimit, login);
router.get("/session", requireAuth, (_req, res) => res.json({ ok: true }));
router.post("/logout", requireAuth, logout);

module.exports = router;
